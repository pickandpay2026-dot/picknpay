

## 2. The Shopping Centre Analogy (Full Table)

| Technical concept | Analogy |
|---|---|
| Frontend (Next.js) | Shopping centre's **customer-facing shops** — what people see and interact with |
| Routes | Shopping centre **entrances and directions** — signs that tell customers where to go |
| **Controllers** | **Shop assistants** — the staff member who receives your request and handles it |
| Models (Eloquent) | The **stockroom and inventory system** — where goods are stored and tracked |
| Migrations | **Building the shelves** — defining the layout of the stockroom |
| Middleware | **Security guards / turnstiles** — checks before you reach the assistant |
| Form Requests | The assistant's **checklist** — "did you fill in every field correctly?" |
| API Resources | **Gift wrapping / receipts** — how data is presented back to the customer |
| Services / Actions | **Back-office specialists** — complex tasks the assistant hands off to |
| Sanctum tokens | **VIP wristbands** — proof you're allowed in |
| Database (PostgreSQL) | The **warehouse** behind the shops |

The mental model for this whole guide:

> A customer (Next.js) walks through an **entrance** (route), is checked by a **guard** (middleware), reaches a **shop assistant** (controller), who checks their **paperwork** (form request), fetches stock from the **stockroom** (model), and hands back a nicely **wrapped parcel** (API resource).

**Your job in this guide is to learn to be the shop assistant.**

---

## 3. What Is a Controller, Really?

A controller is **a PHP class with methods**. That's it.

Its job is to:

1. **Receive** an incoming HTTP request.
2. **Coordinate** the work — validate input, talk to models, call services.
3. **Return** a response — JSON for your Next.js frontend.

A controller is **not** where long-term business logic should live (see §12). At the beginner stage, though, a controller is the perfect place to learn how the pieces fit together.

**Analogy:** The shop assistant doesn't manufacture products. They take your order, check you've paid, fetch the item from the back, and hand it to you. The manufacturing happened elsewhere.

---

## 4. Where Controllers Live in Laravel 13

```
picknpay/
├── app/
│   └── Http/
│       └── Controllers/
│           ├── Controller.php          ← base class (keep it)
│           ├── ProductController.php
│           └── Auth/
│               └── LoginController.php
├── routes/
│   ├── web.php                          ← browser routes
│   └── api.php                          ← API routes (for Next.js)
└── ...
```

Key facts:

- Controllers live in `app/Http/Controllers/`.
- The base `Controller.php` exists so you can add shared helpers later. Your controllers **extend** it.
- For your Next.js frontend, most of your controllers will be registered in `routes/api.php`, not `routes/web.php`.

---

## 5. Your First Controller: A Single "Shop Assistant"

### 5.1 Create it with artisan

```bash
php artisan make:controller WelcomeController
```

This creates `app/Http/Controllers/WelcomeController.php`:

```php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class WelcomeController extends Controller
{
    //
}
```

### 5.2 Add a method

```php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class WelcomeController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'message' => 'Welcome to PicknPay!',
            'shop'    => 'Open for business',
        ]);
    }
}
```

Line by line:

- `namespace App\Http\Controllers;` — where this class lives.
- `extends Controller` — inherits from Laravel's base controller.
- `public function index()` — the method that runs when this route is hit.
- `: JsonResponse` — explicit return type (PHP 8.4 supports it; be explicit).
- `response()->json([...])` — builds a JSON response.

**Analogy:** You've hired your first shop assistant and given them one job: say "Welcome to PicknPay."

### 5.3 Wire it to a route

Open `routes/api.php`:

```php
<?php

use App\Http\Controllers\WelcomeController;
use Illuminate\Support\Facades\Route;

Route::get('/welcome', [WelcomeController::class, 'index']);
```

The `[ClassName::class, 'methodName']` syntax is the modern (Laravel 8+) way. Learn it — you'll use it constantly.

**Analogy:** You've put a sign at the entrance: "Welcome enquiries → Assistant at desk 1."

### 5.4 Test it

```bash
php artisan serve
```

Visit `http://127.0.0.1:8000/api/welcome`:

```json
{
    "message": "Welcome to PicknPay!",
    "shop": "Open for business"
}
```

**You just wrote a controller.** Everything else is refinement.

---

## 6. Wiring Routes to Controllers

```php
// 1. Array syntax (preferred)
Route::get('/products', [ProductController::class, 'index']);

// 2. Route with a parameter
Route::get('/products/{id}', [ProductController::class, 'show']);

// 3. Route group with a prefix
Route::prefix('v1')->group(function () {
    Route::get('/products', [ProductController::class, 'index']);
});
```

### Route parameters → method arguments

```php
Route::get('/products/{id}', [ProductController::class, 'show']);
```

```php
public function show(string $id): JsonResponse
{
    return response()->json(['product_id' => $id]);
}
```

**Analogy:** The sign says "Product enquiries, please bring the product ID." The assistant receives whatever the customer hands over.

### Route model binding

If the route parameter name matches a type-hinted model, Laravel fetches it automatically:

```php
Route::get('/products/{product}', [ProductController::class, 'show']);
```

```php
use App\Models\Product;

public function show(Product $product): JsonResponse
{
    return response()->json($product);
}
```

If the product doesn't exist, Laravel returns **404 automatically**.

**Analogy:** Instead of handing the assistant a receipt number, you hand them the actual product — and if it doesn't exist, they say "not in stock" (404).

---

## 7. Resource Controllers: A Full Shop Crew

```bash
php artisan make:controller ProductController --resource --model=Product
```

Or, for an API-only controller (no `create` / `edit` views — what you want for Next.js):

```bash
php artisan make:controller Api/ProductController --api --model=Product
```

That gives you:

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index()      { /* list all    */ }
    public function store(Request $request)  { /* create one */}
    public function show(Product $product)   { /* show one   */}
    public function update(Request $request, Product $product) { /* update */}
    public function destroy(Product $product) { /* delete */ }
}
```

Register all routes at once:

```php
Route::apiResource('products', ProductController::class);
```

| Verb | URI | Method | Purpose |
|---|---|---|---|
| GET | `/api/products` | `index` | list |
| POST | `/api/products` | `store` | create |
| GET | `/api/products/{product}` | `show` | read one |
| PUT/PATCH | `/api/products/{product}` | `update` | update |
| DELETE | `/api/products/{product}` | `destroy` | delete |

**Analogy:** Instead of one assistant, you now have a **shop crew** — one person for each job.

---

## 8. Requests, Validation, and Form Requests

### 8.1 Inline validation

```php
public function store(Request $request): JsonResponse
{
    $validated = $request->validate([
        'name'  => ['required', 'string', 'max:255'],
        'price' => ['required', 'numeric', 'min:0'],
    ]);

    $product = Product::create($validated);

    return response()->json($product, 201);
}
```

If validation fails, Laravel automatically returns a **422 JSON response** with errors.

### 8.2 Form Requests

```bash
php artisan make:request StoreProductRequest
```

`app/Http/Requests/StoreProductRequest.php`:

```php
<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // tightened in §10
    }

    public function rules(): array
    {
        return [
            'name'        => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'price'       => ['required', 'numeric', 'min:0'],
            'stock'       => ['required', 'integer', 'min:0'],
        ];
    }
}
```

Controller becomes:

```php
public function store(StoreProductRequest $request): JsonResponse
{
    $product = Product::create($request->validated());

    return response()->json($product, 201);
}
```

**Analogy:** The form request is the assistant's **checklist**. It remembers the rules so the assistant doesn't have to.

---

## 9. Controllers + Eloquent Models (PostgreSQL)

### 9.1 A Postgres-ready migration

```bash
php artisan make:model Product -m
```

`database/migrations/..._create_products_table.php`:

```php
public function up(): void
{
    Schema::create('products', function (Blueprint $table) {
        $table->id();
        $table->string('name');
        $table->text('description')->nullable();
        $table->decimal('price', 10, 2);
        $table->integer('stock')->default(0);
        $table->timestamps();
    });
}
```

> **Postgres tip:** `decimal(10,2)` is safe for money in Postgres. Avoid `float` for currency — ever.

### 9.2 The model

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'description', 'price', 'stock'];
}
```

### 9.3 Controller uses the model

```php
public function index(): JsonResponse
{
    $products = Product::query()
        ->latest()
        ->paginate(20);

    return response()->json($products);
}

public function show(Product $product): JsonResponse
{
    return response()->json($product);
}
```

**Analogy:** The assistant (controller) walks into the **stockroom** (model), asks "what's on the shelves?", and returns the answer. The controller never *is* the stockroom — it just uses it.

---

## 10. Controllers + Sanctum (API Auth for Next.js)

### 10.1 Protecting routes

```php
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('products', ProductController::class)
        ->except(['index', 'show']); // public browsing
});
```

Now only authenticated users can `POST`, `PUT`, `DELETE`.

### 10.2 Accessing the current user

```php
public function store(StoreProductRequest $request): JsonResponse
{
    $product = $request->user()->products()->create($request->validated());

    return response()->json($product, 201);
}
```

### 10.3 Authorizing a specific resource

```php
public function authorize(): bool
{
    return $this->user()?->can('create', Product::class) ?? false;
}
```

**Analogy:** Sanctum is the **VIP wristband** system. The guard checks before you reach the assistant. No wristband → **401**.

---

## 11. Returning JSON to Next.js: Resources and Responses

### 11.1 The naive way (fine early on)

```php
return response()->json($product);
```

### 11.2 The better way: API Resources

```bash
php artisan make:resource ProductResource
```

```php
<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'          => $this->id,
            'name'        => $this->name,
            'description' => $this->description,
            'price'       => (float) $this->price,
            'stock'       => (int) $this->stock,
            'created_at'  => $this->created_at->toIso8601String(),
        ];
    }
}
```

In the controller:

```php
use App\Http\Resources\ProductResource;

public function index(): JsonResponse
{
    return ProductResource::collection(Product::latest()->paginate(20))
        ->response();
}

public function show(Product $product): JsonResponse
{
    return (new ProductResource($product))->response();
}
```

**Analogy:** The assistant **wraps** the product and prints a **receipt** (the resource). The customer gets exactly what they expect.

---

## 12. Thin Controllers: What Belongs and What Doesn't

**Belongs in the controller:**

- ✅ Receiving the request
- ✅ Handing off to a form request for validation
- ✅ Calling a model or service
- ✅ Returning a response

**Does NOT belong (long-term):**

- ❌ Email sending
- ❌ Payment processing
- ❌ Multi-step order creation logic
- ❌ Third-party API calls
- ❌ Heavy queries (use scopes, repositories, query classes)

**Rule of thumb:** if a controller method is over ~20 lines, extract something.

**Analogy:** The shop assistant should **hand off** large jobs to back-office specialists. If every assistant is also doing accounting, the shop slows down.

---

## 13. A Full PicknPay Example: ProductController

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::query()
            ->when($request->string('q')->toString(), fn ($q, $search) =>
                $q->where('name', 'ilike', "%{$search}%")
            )
            ->latest()
            ->paginate(20);

        return ProductResource::collection($products)->response();
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $product = $request->user()
            ->products()
            ->create($request->validated());

        return (new ProductResource($product))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Product $product): JsonResponse
    {
        return (new ProductResource($product))->response();
    }

    public function update(UpdateProductRequest $request, Product $product): JsonResponse
    {
        $product->update($request->validated());

        return (new ProductResource($product))->response();
    }

    public function destroy(Product $product): JsonResponse
    {
        $this->authorize('delete', $product);
        $product->delete();

        return response()->json(status: 204);
    }
}
```

Read it out loud using the analogy:

- `index()` — "list products on the shelves" (query + gift-wrap + return).
- `store()` — "confirm the checklist (form request), ask the stockroom to register a new item."
- `show()` — "hand over the one product, gift-wrapped."
- `update()` — "edit the product, return the updated version."
- `destroy()` — "check the VIP wristband (policy), remove it from stock."

> **Postgres note:** `ilike` is Postgres-specific case-insensitive search. MySQL: `like` with `utf8mb4_unicode_ci`. SQLite: `lower()`.

---

## 14. Practice Exercises

Do these in order. Each builds on the last.

### Exercise 1 — Hello, Assistant
Create a `VendorController` with an `index` method returning:
```json
{ "vendors": ["PicknPay Market", "PicknPay Express"] }
```
Wire to `GET /api/vendors`. Test with curl or your browser.

### Exercise 2 — Add a Route Parameter
Add `show(string $id)`. Route: `GET /api/vendors/{id}`. Return `{ "vendor_id": "<id>" }`.

### Exercise 3 — Route Model Binding
Create a `Vendor` model + migration (`name`, `email`). Change `show()` to accept `Vendor $vendor` and return the model. Confirm a 404 on unknown ids.

### Exercise 4 — Full Resource
Run `php artisan make:controller Api/VendorController --api --model=Vendor` and implement all five methods. Wire with `Route::apiResource('vendors', ...)`.

### Exercise 5 — Form Request
Create `StoreVendorRequest` with rules: `name` required, `email` required|email|unique. Use it in `store()`.

### Exercise 6 — API Resource
Create `VendorResource`. Return it from `index` and `show`.

### Exercise 7 — Sanctum Protection
Protect `POST`, `PUT`, `DELETE` with `auth:sanctum`. Test with `curl -H "Authorization: Bearer <token>"`.

### Exercise 8 — Query Filtering
Add `?q=...` filtering to `VendorController@index`, case-insensitive, using Postgres `ilike`.

---

## 15. Common Beginner Mistakes

| Mistake | Fix |
|---|---|
| All logic in one method | Extract form requests, services, resources |
| Returning raw models with all columns | Use API Resources |
| Forgetting return types | Use PHP 8.4 return types |
| Using `Request` for everything | Use `StoreProductRequest`, `UpdateProductRequest` |
| Not validating | Always validate before writing to the DB |
| `float` for money in Postgres | Use `decimal(10,2)` or integer cents |
| Missing `auth:sanctum` on write routes | Wrap them with `Route::middleware('auth:sanctum')` |
| Trusting client-supplied `user_id` | Use `$request->user()` |
| Long `index()` methods | Extract query scopes or `ProductQuery` classes |
| Testing only via Next.js | Test with `curl` or `php artisan tinker` too |

---

## 16. Cheat Sheet

**Create a controller:**
```bash
php artisan make:controller ProductController
php artisan make:controller Api/ProductController --api --model=Product
```

**Route to controller:**
```php
Route::get('/products', [ProductController::class, 'index']);
Route::apiResource('products', ProductController::class);
Route::middleware('auth:sanctum')->group(fn () => /* ... */);
```

**Minimal JSON controller method:**
```php
public function index(): JsonResponse
{
    return response()->json(Product::latest()->get());
}
```

**With form request, resource, and pagination:**
```php
public function index(): JsonResponse
{
    return ProductResource::collection(Product::paginate(20))->response();
}
```

**Cheat-sheet analogy:**

| You want... | Use... | Analogy |
|---|---|---|
| Route a request | `routes/api.php` | Entrance sign |
| Validate input | `FormRequest` | Checklist |
| Read data | Eloquent model | Stockroom |
| Format output | `JsonResource` | Gift wrap |
| Protect a route | `auth:sanctum` | VIP wristband |
| Handle the request | Controller method | Shop assistant |

---

## You're Done (With the First Lap)

You now know:

- What a controller **is** (a class with methods).
- How **routes** find controllers.
- How to **validate** with form requests.
- How to **read/write** with Eloquent and Postgres.
- How to **protect** routes with Sanctum.
- How to **shape** JSON for Next.js with resources.
- Why **thin controllers** matter.

Go back to §14 and **build PicknPay** one controller at a time. When you can write a `ProductController` without looking, you've graduated from "beginner" to "productive."

Welcome to Laravel. Your shopping centre is open. 🛒