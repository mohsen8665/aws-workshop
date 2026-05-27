# MealPrep — Architecture Design

## 1. System Components and Responsibilities

```
┌─────────────────────────────────────────────────────────────┐
│                        API Gateway                          │
│          (HTTP routes → Lambda function mapping)            │
└────────────┬──────────────┬──────────────┬──────────────────┘
             │              │              │
     ┌───────▼──────┐ ┌─────▼──────┐ ┌────▼────────────┐
     │   Recipe     │ │  MealPlan  │ │  GroceryList    │
     │   Service    │ │  Service   │ │  Service        │
     │              │ │            │ │                 │
     │ CRUD for     │ │ Weekly     │ │ Aggregates      │
     │ recipe       │ │ calendar   │ │ ingredients     │
     │ library      │ │ (day+slot) │ │ across plan,    │
     │              │ │            │ │ scales servings,│
     │              │ │            │ │ tracks check-off│
     └───────┬──────┘ └─────┬──────┘ └────┬────────────┘
             │              │              │
             └──────────────▼──────────────┘
                      ┌─────────────┐
                      │    Store    │
                      │  (in-memory │
                      │   → DynamoDB│
                      │   in prod)  │
                      └─────────────┘
```

| Component | File | Responsibility |
|---|---|---|
| API Gateway | (infra) | Routes HTTP requests, enforces auth via Cognito authorizer |
| Recipe Service | `src/recipes.ts` | Create, read, update, delete recipes; owns `Ingredient` composition |
| MealPlan Service | `src/mealPlans.ts` | Create weekly plans; assign/remove recipes per day+slot |
| GroceryList Service | `src/groceryLists.ts` | Generate consolidated lists from a plan (serving-scaled); item check-off |
| Store | `src/store.ts` | Thin data access layer; currently in-memory Maps, maps 1:1 to DynamoDB tables |
| Models | `src/models.ts` | Shared TypeScript interfaces: `Recipe`, `MealPlan`, `GroceryList`, `GroceryItem` |

---

## 2. Data Flow

### 2a. Plan a week and generate a grocery list

```
Client
  │
  ├─► POST /recipes              → RecipeService.createRecipe()
  │                                Store.recipes.set(id, recipe)
  │
  ├─► POST /meal-plans           → MealPlanService.createMealPlan(weekStart)
  │                                Store.mealPlans.set(id, plan)
  │
  ├─► PUT /meal-plans/{id}/meals → MealPlanService.setMeal(planId, day, slot, {recipeId, servings})
  │                                Store.mealPlans.set(id, updatedPlan)
  │
  └─► POST /grocery-lists        → GroceryListService.generateGroceryList(mealPlanId)
        │
        ├─ reads MealPlan from Store
        ├─ for each PlannedMeal: reads Recipe, computes scale = desired/base
        ├─ aggregates Ingredients by (name, unit), sums scaled quantities
        └─ writes GroceryList to Store → returns to client
```

### 2b. Check off grocery items

```
Client
  └─► PATCH /grocery-lists/{id}/items/{name}
        └─ GroceryListService.checkItem(listId, itemName, checked)
             └─ mutates GroceryItem.checked in Store → returns updated list
```

### Serving-size scaling formula

```
scaledQuantity = ingredient.quantity × (plannedServings / recipe.baseServings)
```

Applied at list-generation time; the recipe itself is never mutated.

---

## 3. Authentication and Authorization

### Approach: Amazon Cognito + API Gateway JWT Authorizer

```
Client ──► Cognito User Pool ──► JWT (ID token)
              │
              ▼
Client ──► API Gateway (Authorization: Bearer <token>)
              │
              ▼
         JWT Authorizer validates token signature + expiry
              │
         ┌────▼─────────────────────────────────┐
         │  Claims extracted from token:         │
         │  sub  → userId (partition key)        │
         │  email, name → profile                │
         └──────────────────────────────────────┘
              │
              ▼
         Lambda handler — userId injected from context,
         never trusted from request body
```

### Authorization rules

| Resource | Rule |
|---|---|
| Recipe | Owner-only: `recipe.userId === requestContext.userId` |
| MealPlan | Owner-only: `plan.userId === requestContext.userId` |
| GroceryList | Derived from MealPlan; inherits same owner check |
| Public recipes | Optional future: `recipe.isPublic === true` allows read by any authenticated user |

All data is scoped per user. Cross-user access is denied at the service layer before any Store read/write.

---

## 4. Data Storage and Encryption Strategy

### Storage: Amazon DynamoDB (single-table design)

```
Table: mealprep-{env}

PK (partition key)   SK (sort key)         Attributes
─────────────────    ──────────────────    ──────────────────────────────
USER#{userId}        RECIPE#{recipeId}     name, servings, ingredients,
                                           prepMinutes, tags, createdAt

USER#{userId}        PLAN#{planId}         weekStart, meals{}, createdAt

USER#{userId}        GROCERY#{listId}      mealPlanId, items[], generatedAt
```

Single-table layout keeps all user data co-located for efficient `Query` by `PK = USER#{userId}`.

### Encryption

| Layer | Mechanism |
|---|---|
| At rest | DynamoDB encryption at rest with AWS-managed key (SSE-KMS); upgrade to customer-managed CMK for compliance requirements |
| In transit | TLS 1.2+ enforced by API Gateway and DynamoDB SDK; no plaintext connections permitted |
| Sensitive fields | No PII beyond email/name in Cognito; ingredient and meal data is not classified as sensitive but is encrypted at rest by default |
| Secrets | API keys and config stored in AWS Secrets Manager; injected into Lambda via environment variables at deploy time, never hardcoded |

### Backup and retention

- DynamoDB Point-in-Time Recovery (PITR) enabled — 35-day rolling window.
- TTL attribute on GroceryList items: auto-expire lists older than 90 days.

---

## 5. External Integrations

### Current MVP (none — fully self-contained)

The MVP has no external service dependencies. All data is generated and stored internally.

### Planned integrations (post-MVP)

| Integration | Purpose | Mechanism |
|---|---|---|
| Amazon Cognito | User identity, JWT issuance, social login (Google/Apple) | Cognito User Pool + API Gateway authorizer |
| Amazon DynamoDB | Persistent storage replacing in-memory store | AWS SDK v3 `DynamoDBDocumentClient` |
| Amazon S3 | Recipe image uploads | Pre-signed PUT URLs generated by Lambda; images served via CloudFront |
| AWS Lambda | Serverless compute for all service handlers | Each service module becomes one or more Lambda functions |
| Amazon API Gateway (HTTP API) | REST surface, JWT auth, rate limiting | Routes map to Lambda handlers |
| Amazon CloudWatch | Structured logging, metrics, alarms | Lambda built-in integration; custom metrics for WAU and meals-planned |
| Grocery retailer API (optional) | Price lookup, product matching for grocery items | Outbound HTTPS from Lambda; credentials in Secrets Manager |

### Serverless deployment topology

```
                    ┌──────────────┐
                    │   Route 53   │  api.mealprep.app
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │ API Gateway  │  HTTP API
                    │ (JWT auth)   │
                    └──────┬───────┘
          ┌────────────────┼────────────────┐
          │                │                │
   ┌──────▼──────┐  ┌──────▼──────┐  ┌─────▼───────┐
   │  recipes    │  │  meal-plans │  │  grocery    │
   │  Lambda     │  │  Lambda     │  │  Lambda     │
   └──────┬──────┘  └──────┬──────┘  └─────┬───────┘
          └────────────────┼────────────────┘
                           │
                    ┌──────▼───────┐
                    │  DynamoDB    │  mealprep-{env}
                    └──────────────┘
```

---

## Appendix: Key Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Store abstraction | Thin Map wrapper | Drop-in swap to DynamoDB without touching service logic |
| Serving scale | Computed at list-generation, not stored | Recipes stay immutable; re-generating the list always reflects current plan |
| Ingredient aggregation key | `name::unit` | Prevents false merges (e.g., `200 g` + `2 tbsp` of olive oil stay separate) |
| Single-table DynamoDB | `USER#{id}` partition | All user data in one query; avoids cross-table joins |
| Serverless | Lambda + API Gateway | Zero idle cost; scales to zero between uses — fits "busy professional" usage pattern |
