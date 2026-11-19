




## Chapter 5: Understanding Routing

### 1. Learning Objectives

By the end of this chapter you will be able to:

- Explain what a route is and why every web application needs them.
- Read a URL and break it into its parts: protocol, host, port, path, segment, query string, fragment.
- Explain the difference between a full-page (traditional) navigation and a client-side navigation.
- Explain what Server-Side Rendering (SSR) is and how it differs from Client-Side Rendering (CSR).
- Describe how the Next.js App Router turns folders and files into URLs.
- Identify which special filenames Next.js treats as routes, layouts, loading states, error states, and not-found pages.
- Draw a folder tree and correctly predict the URL each folder produces.
- Explain nested routes, route groups, dynamic routes, and query parameters at a conceptual level (each is covered in depth in Chapters 7 and 8).
- Navigate between pages using the four approved methods and know when each applies (Chapter 9 covers each in full).
- Avoid the five most common beginner routing mistakes.

### 2. Prerequisites

- Basic HTML: you know what an `<a href="...">` tag does.
- Basic CSS: you can read a `className` attribute.
- Introductory JavaScript: you can read a `function`, an `import`, and a JSX fragment.
- You have read Chapter 1 and can explain what a dashboard is.
- You have the proposed folder layout in your head:

```
D:\picknpay\picknpay-web
├─ app\            ← Next.js App Router lives here
├─ components\
├─ public\
├─ package.json
└─ next.config.js
```

You do **not** need to know React components yet. Chapter 10 covers them. Here we only touch the minimum React needed to read a page file.

---

### 3. Conceptual Explanation

A **route** is a URL path that an application recognises and responds to. It is a *contract*: "when someone requests this path, show them this screen."

The **Shopping Centre Analogy (5-year-old version):** A shopping centre has numbered doors and corridors. Door `/dashboard` opens into the concierge desk. Corridor `/products` leads to the product hall. Corridor `/products/125` leads to shelf 125 in that hall. If a shop isn't on the directory, you can't find it — that shop effectively has no door. In a web app, a route *is* the door. No route, no access.

**Precise technical meaning:** A route is a mapping from an HTTP request path (plus method) to a rendered response. In a classic server app, that mapping lives in a router table. In the Next.js App Router, that mapping is derived from the folder structure inside `app/`.

---

### 4. Why the Concept Exists

- **The web is address-based.** Every browser action — typing a URL, clicking a link, hitting refresh, bookmarking, sharing — is a URL request. If a screen has no unique URL, it cannot be bookmarked, shared, or refreshed reliably.
- **Deep-linking.** A customer should be able to send a friend `http://localhost:3000/products/125` and land on the exact product.
- **Separation of concerns.** Each route gets one job. `/products` lists; `/products/[id]` details. Mixing them produces unmaintainable files.
- **Browser history.** Back and forward buttons work only when navigation goes through the router.

---

### 5. How It Works Internally (Next.js App Router)

#### 5.1 The anatomy of a URL

Take this URL:

```
http://localhost:3000/products/125?sort=price#reviews
└──┬───┘ └───┬───┘ └──┬───┘ └────┬──────┘ └──┬────┘ └──┬───┘
 protocol   host    port     path          query   fragment
```

| Part | Value | Meaning |
|------|-------|---------|
| Protocol | `http` | How to talk to the server |
| Host | `localhost` | Which machine |
| Port | `3000` | Which service on that machine (frontend dev server) |
| Path | `/products/125` | Which *page* |
| Segments | `products`, `125` | The pieces between slashes |
| Query | `sort=price` | Optional parameters, key/value pairs |
| Fragment | `reviews` | In-page anchor; never sent to the server |

**Routing is about the path and query.** The protocol, host and port just get you to the app.

#### 5.2 Folder → URL mapping

Next.js App Router walks `app/` and treats **each folder name as a URL segment**. The folder that contains a file named `page.js` becomes a route.

Proposed mapping for PicknPay:

```
app/
├─ page.js                       → /
├─ login/
│  └─ page.js                    → /login
├─ register/
│  └─ page.js                    → /register
├─ dashboard/
│  ├─ layout.js                  → (layout, not a route)
│  └─ page.js                    → /dashboard
├─ products/
│  ├─ page.js                    → /products
│  └─ [id]/
│     └─ page.js                 → /products/:id  (e.g. /products/125)
├─ shops/
│  ├─ page.js                    → /shops
│  └─ [id]/
│     └─ page.js                 → /shops/:id
├─ services/
│  ├─ page.js                    → /services
│  └─ [id]/
│     └─ page.js                 → /services/:id
├─ orders/
│  ├─ page.js                    → /orders
│  └─ [id]/
│     └─ page.js                 → /orders/:id
├─ budget/
│  └─ page.js                    → /budget
├─ notifications/
│  └─ page.js                    → /notifications
├─ profile/
│  └─ page.js                    → /profile
└─ settings/
   └─ page.js                    → /settings
```

Read it as: **folder = segment, `page.js` = "this folder is a page."** A folder *without* `page.js` is not itself a route (it just holds child routes or shared layouts).

#### 5.3 The special files

The App Router has a fixed vocabulary. The important ones:

| File | Purpose | Becomes a route? |
|------|---------|------------------|
| `page.js` | The UI for a route | ✅ Yes |
| `layout.js` | Wraps its folder and all children; persists across navigation | ❌ No |
| `loading.js` | Automatic Suspense fallback while the page loads | ❌ No |
| `error.js` | Error boundary for the segment | ❌ No |
| `not-found.js` | UI for "no such record" / 404 | ❌ No |
| `route.js` | A raw HTTP handler (API endpoint). **Not used for pages.** | ✅ API only |

You will use `page.js` and `layout.js` in almost every folder. The others appear where needed.

**Important:** naming a file `index.js` — which was the *Pages Router* convention — does **not** create a route in the App Router. Only `page.js` does. This is one of the single most common beginner mistakes.

#### 5.4 Nesting

Nesting folders produces nested URLs **and** nested layouts:

```
app/dashboard/settings/page.js  →  /dashboard/settings
```

The `dashboard/layout.js` still wraps it. This is *layout inheritance*: the parent layout survives across child navigations. Covered fully in Chapter 7.

#### 5.5 Client-side navigation vs. full-page navigation

Two ways to move between routes:

| | Full-page (traditional) | Client-side (App Router `Link`) |
|---|---|---|
| Trigger | `<a href="/products">` | `<Link href="/products">` |
| What happens | Browser requests the document; server returns a whole new HTML page; React re-mounts | `Link` intercepts the click; App Router fetches only the segment's data; React swaps the tree |
| Feels | Slow; flash | Instant |
| Preserves state | ❌ | ✅ (within the same layout boundary) |
| History | ✅ | ✅ |

**The rule for PicknPay:** use `Link` (or programmatic `router.push`) for every in-app navigation. Use a plain `<a>` only for external sites (e.g., a merchant's own website).

#### 5.6 Server-Side Rendering (SSR) vs. Client-Side Rendering (CSR)

- **CSR:** the browser downloads HTML with no content, downloads JavaScript, and *the browser builds the page*. Feels blank for a moment on slow devices.
- **SSR:** the server builds the HTML for the page *before* sending it. The browser paints content sooner and search engines can read it.
- **App Router default:** components are **Server Components** — they render on the server. You opt into the browser with `"use client"` at the top of a file (Chapter 22).

You don't need to choose here. Just know: what you write in `page.js` runs on the server by default.

#### 5.7 Dynamic routes, at a glance

`app/products/[id]/page.js` matches **any** single segment: `/products/1`, `/products/125`, `/products/abc`. The value of `id` is passed to the page as a prop:

```jsx
export default function ProductPage({ params }) {
  // params.id === "125" when the URL is /products/125
  return <h1>Product {params.id}</h1>;
}
```

Note: `params.id` is a **string**, always — even when it looks like a number. Full treatment in Chapter 8.

#### 5.8 Query parameters, at a glance

`/products?sort=price&max=2000` — the path `/products` matches `products/page.js`, and the query is available via `useSearchParams()` (Chapter 9). Query params are for *filters and options*, not identity. `/products/[id]` is for identity.

#### 5.9 Route groups, at a glance

A folder in parentheses — `(marketing)` — is *invisible to the URL*. Its only purpose is to share a layout or organise files. Chapter 7 covers when this helps.

---

### 6. When and When Not to Use Each Routing Concept

| Concept | Use when | Do NOT use when |
|---------|----------|------------------|
| Static route (`products/page.js`) | The screen is the same for every visitor | The screen depends on which item is being viewed |
| Dynamic route (`products/[id]/page.js`) | The screen is keyed to a single record | You're only filtering (use query params) |
| Query string (`?sort=price`) | Sorting, filtering, pagination | Identifying a record |
| Route group (`(marketing)`) | Sharing a layout or grouping files | You think it changes the URL — it does not |
| `loading.js` | A route fetches data slowly | The route renders instantly with static content |
| `<Link>` | Every in-app navigation | External URLs (use `<a>`) |
| `router.push()` | Navigating in *response to an event* (after login) | User clicked a link (use `<Link>`) |

---

### 7. Connections to Other Frontend Concepts

- **Layouts (Ch. 7):** routes nest; layouts wrap them.
- **Dynamic routes (Ch. 8):** the `[id]` mechanism is a routing concept.
- **Navigation (Ch. 9):** `Link`, `useRouter`, `usePathname`, `useSearchParams`.
- **Pages (Ch. 14):** a route and a page are nearly synonymous in the App Router; Ch. 14 draws the distinctions precisely.
- **Backend integration (Ch. 19):** the path `/products/125` tells the page *which* backend request to make (`GET /api/products/125`, hypothetical).

---

### 8. Practical PicknPay Example — the full proposed route table

| URL | Folder/file | Zone | Responsibility |
|-----|-------------|------|----------------|
| `/` | `app/page.js` | Public | Landing page with login/register CTA |
| `/login` | `app/login/page.js` | Public | Login form |
| `/register` | `app/register/page.js` | Public | Registration form |
| `/dashboard` | `app/dashboard/page.js` | Auth | Customer hub (Chapter 3) |
| `/products` | `app/products/page.js` | Auth | Product listing + filters |
| `/products/[id]` | `app/products/[id]/page.js` | Auth | Single product detail |
| `/shops` | `app/shops/page.js` | Auth | Shop listing |
| `/shops/[id]` | `app/shops/[id]/page.js` | Auth | Single shop detail |
| `/services` | `app/services/page.js` | Auth | Service listing |
| `/services/[id]` | `app/services/[id]/page.js` | Auth | Single service detail |
| `/budget` | `app/budget/page.js` | Auth | Budget-based discovery (products/shops/services) |
| `/orders` | `app/orders/page.js` | Auth | Order history |
| `/orders/[id]` | `app/orders/[id]/page.js` | Auth | Single order detail |
| `/notifications` | `app/notifications/page.js` | Auth | Notifications |
| `/profile` | `app/profile/page.js` | Auth | View/edit personal info |
| `/settings` | `app/settings/page.js` | Auth | Preferences |

**Do not assume a route is protected because it lives in a folder.** Placing `app/dashboard/page.js` inside `app/dashboard/` protects nothing. Protecting authenticated routes requires an auth check — in a layout, middleware, or a server-side check — and that is discussed in Chapter 6. Anyone can type `localhost:3000/dashboard` and reach the page. **Placement is not protection.** Memorise that.

---

### 9. Annotated Code Example

A small, realistic slice of the PicknPay routing tree. Three files, each tiny, so every line is clear.

```jsx
// app/products/page.js
// Matches:  http://localhost:3000/products
// Role:     listing page. Later this will list products from the API.
export default function ProductsPage() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Products</h1>
    </main>
  );
}
```

```jsx
// app/products/[id]/page.js
// Matches:  http://localhost:3000/products/125
// Role:     single product detail. params.id is a STRING.
export default function ProductDetailPage({ params }) {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Product {params.id}</h1>
    </main>
  );
}
```

```jsx
// app/dashboard/layout.js
// Matches: nothing itself. WRAPS /dashboard and all its children.
// Role:     shared shell — sidebar + header — for authenticated pages.
import Link from "next/link";

export default function DashboardLayout({ children }) {
  return (
    <div className="min-h-screen flex">
      <aside className="w-56 border-r p-4">
        <nav className="flex flex-col gap-2">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/products">Products</Link>
          <Link href="/shops">Shops</Link>
          <Link href="/services">Services</Link>
          <Link href="/budget">Budget</Link>
          <Link href="/orders">Orders</Link>
        </nav>
      </aside>
      <section className="flex-1 p-6">{children}</section>
    </div>
  );
}
```

### 10. Line-by-Line Explanation

**`app/products/page.js`**

| Line | What it does | Why |
|------|--------------|-----|
| `export default function ProductsPage()` | Defines the page component | The App Router requires `page.js` to default-export a component |
| `return (` | Begins JSX | A component returns one tree of UI |
| `<main className="p-6">` | Semantic container with Tailwind padding | `<main>` is the correct landmark; `p-6` is breathing room |
| `<h1 className="text-2xl font-bold">Products</h1>` | Visible heading | Confirms to the reader which route they're on |

**`app/products/[id]/page.js`**

| Line | What it does | Why |
|------|--------------|-----|
| `export default function ProductDetailPage({ params })` | Receives `params` prop from the router | The App Router passes route parameters as props to `page.js` |
| `<h1>Product {params.id}</h1>` | Renders the captured segment | `params.id` holds whatever was in the `[id]` slot — a string |

**`app/dashboard/layout.js`**

| Line | What it does | Why |
|------|--------------|-----|
| `import Link from "next/link";` | Pulls in the App Router's client-side link | Required for fast in-app navigation |
| `export default function DashboardLayout({ children })` | Defines the layout; receives `children` | The layout wraps whatever page is rendered inside |
| `<aside ...>` | Semantic sidebar | `<aside>` is the correct landmark for complementary nav |
| `<Link href="/dashboard">Dashboard</Link>` | Links to a sibling route | `Link` gives client-side navigation |
| `<section className="flex-1 p-6">{children}</section>` | Renders the active page | `children` is the page component, injected by the router |

---

### 11. Common Beginner Mistakes

1. **Creating `index.js` instead of `page.js`.** You'll get a 404. App Router pages must be named `page.js`.
2. **Placing files in `app/` with no folder.** `app/products-page.js` is not a route. Routes require a folder containing `page.js`.
3. **Assuming folder presence = protection.** It doesn't (see §8).
4. **Using `<a href>` for internal links.** It forces a full page reload and kills client-side navigation; use `<Link>`.
5. **Treating `params.id` as a number.** It is always a string. `params.id === 125` is always `false`. Use `Number(params.id)` or compare `"125"`.
6. **Putting `"use client"` on every page.** It disables the server-rendering benefits. Add it only where you genuinely need browser APIs (Ch. 22).
7. **Over-nesting.** `app/auth/user/dashboard/main/page.js` is a URL nobody wants. Flat is better unless grouping has a purpose (Ch. 7).
8. **Placing `route.js` next to `page.js` in the same folder.** They collide. A folder may have one or the other, not both.

---

### 12. Incorrect vs. Corrected Implementations

#### Mistake A — `index.js` instead of `page.js`

❌ **Incorrect**

```
app/products/index.js      ← not a route in App Router
```

Visiting `/products` → 404.

✅ **Corrected**

```
app/products/page.js
```

```jsx
// app/products/page.js
export default function ProductsPage() {
  return <h1>Products</h1>;
}
```

#### Mistake B — Using `<a>` for internal navigation

❌ **Incorrect**

```jsx
// app/dashboard/layout.js
export default function DashboardLayout({ children }) {
  return (
    <div>
      <a href="/products">Products</a>   {/* full page reload */}
      <main>{children}</main>
    </div>
  );
}
```

Every click downloads a whole new document; React state is lost; slower, flashes.

✅ **Corrected**

```jsx
// app/dashboard/layout.js
import Link from "next/link";

export default function DashboardLayout({ children }) {
  return (
    <div>
      <Link href="/products">Products</Link>   {/* client-side nav */}
      <main>{children}</main>
    </div>
  );
}
```

#### Mistake C — Treating `params.id` as a number

❌ **Incorrect**

```jsx
export default function ProductDetailPage({ params }) {
  if (params.id === 125) return <p>Found it</p>;  // NEVER true; id is "125"
  return <p>Not found</p>;
}
```

✅ **Corrected**

```jsx
export default function ProductDetailPage({ params }) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) return <p>Invalid product id</p>;
  if (id === 125) return <p>Found it</p>;
  return <p>Not found</p>;
}
```

#### Mistake D — Assuming folder = protection

❌ **Incorrect belief**

> "I put `page.js` in `app/dashboard/`, so only logged-in users can see it."

Anyone can open `http://localhost:3000/dashboard`. ✅ Real protection is a *check* — layout-level auth, middleware, or a server-side redirect — covered in Chapter 6.

---

### 13. Diagram

```
Folder tree                                 URL map
────────────                                ───────
app/
├─ page.js                            →     /
├─ login/page.js                      →     /login
├─ register/page.js                   →     /register
├─ dashboard/
│  ├─ layout.js                       (wraps ↓)
│  ├─ page.js                         →     /dashboard
│  └─ settings/page.js                →     /dashboard/settings
├─ products/
│  ├─ page.js                         →     /products
│  └─ [id]/
│     └─ page.js                      →     /products/:id   (125, abc, …)
├─ shops/
│  ├─ page.js                         →     /shops
│  └─ [id]/page.js                    →     /shops/:id
├─ services/
│  ├─ page.js                         →     /services
│  └─ [id]/page.js                    →     /services/:id
├─ budget/page.js                     →     /budget
├─ orders/
│  ├─ page.js                         →     /orders
│  └─ [id]/page.js                    →     /orders/:id
├─ notifications/page.js              →     /notifications
├─ profile/page.js                    →     /profile
└─ settings/page.js                   →     /settings
```

Navigation flow:

```
/  ──→ /login ──→ /dashboard ──┬─→ /products ─→ /products/[id]
                               ├─→ /shops    ─→ /shops/[id]
                               ├─→ /services ─→ /services/[id]
                               ├─→ /budget   ─→ (matches products/shops/services)
                               ├─→ /orders   ─→ /orders/[id]
                               ├─→ /notifications
                               ├─→ /profile
                               └─→ /settings
```

---

### 14. Exercises

1. **Predict the URL.** For each file below, write the URL it produces:
   - a) `app/profile/page.js`
   - b) `app/orders/[id]/page.js`
   - c) `app/shops/page.js`
   - d) `app/dashboard/settings/page.js`

2. **Predict the file.** For each URL below, name the *file path* under `app/` that produces it:
   - a) `/services`
   - b) `/services/42`
   - c) `/budget`
   - d) `/notifications`

3. **Fix the bug.** This tree produces a 404 for `/products`. Explain why and correct it:
   ```
   app/
   └─ products/
      └─ index.js
   ```

4. **Choose the tool.** For each need, state whether to use a **dynamic route**, a **query parameter**, or a **static route**:
   - a) Show product #125.
   - b) Show all products sorted by price.
   - c) Show the dashboard.
   - d) Show shop #7.

5. **Draw the tree.** Sketch the `app/` folder tree that produces exactly these URLs: `/`, `/login`, `/dashboard`, `/products`, `/products/[id]`, `/shops/[id]`.

---

### 15. Knowledge-Check Questions

1. What is the difference between a **route** and a **URL**?
2. In the App Router, which special filename marks a folder as a route?
3. What does the folder name `[id]` mean?
4. What is the value of `params.id` for `/products/125` — `125` (number) or `"125"` (string)?
5. What is the difference between the path and the query string?
6. Is `app/dashboard/page.js` automatically protected from unauthenticated users? Why or why not?
7. What does `layout.js` do that `page.js` does not?
8. Name the two ways to navigate between routes in the App Router, and say when to use each.
9. What does `route.js` do that `page.js` does not?
10. Why is `<Link>` preferred over `<a>` for internal navigation?

---

### 16. Chapter Assessment

**Part A (10 points).** Write, in prose, the full `app/` folder tree for PicknPay's customer routes (the 16-route table in §8). For each folder, state in one sentence what the route shows and whether it is public or authenticated.

**Part B (10 points).** For each of the following URLs, name every file that is involved in rendering it — the `page.js`, and any `layout.js` files it is wrapped by. Justify each.
- `/dashboard`
- `/products/125`
- `/orders/9`

**Part C (5 points).** Write a corrected version of this code and explain each correction:

```jsx
// app/shops/[id]/page.js
export default function ShopDetailPage({ params }) {
  return (
    <a href="/shops">
      Back (shop {params.id + 1})
    </a>
  );
}
```

**Part D (5 points).** Explain, in a paragraph, why placing `page.js` in `app/dashboard/` is not the same as protecting it.

---

### Solutions to selected exercises and assessment

**§14.1** a) `/profile` · b) `/orders/:id` · c) `/shops` · d) `/dashboard/settings`
**§14.2** a) `app/services/page.js` · b) `app/services/[id]/page.js` · c) `app/budget/page.js` · d) `app/notifications/page.js`
**§14.3** Rename `index.js` → `page.js`. App Router uses `page.js`, not `index.js`.
**§14.4** a) dynamic route · b) query parameter (`/products?sort=price`) · c) static route · d) dynamic route
**§14.5** Answer is the tree in §13 minus the routes listed.

**§16 Part C solution:**

```jsx
// app/shops/[id]/page.js
import Link from "next/link";

export default function ShopDetailPage({ params }) {
  const id = Number(params.id);           // correction 1: convert "9" to 9
  return (
    <Link href="/shops">                  {/* correction 2: use Link for in-app nav */}
      Back (shop {id + 1})
    </Link>
  );
}
```

Corrections:
1. `params.id` is a string; `params.id + 1` produces `"91"` (concatenation). Convert with `Number(...)` before arithmetic.
2. `<a href>` causes a full reload; `<Link>` uses client-side navigation.

**§16 Part D solution outline:** The App Router determines *which file to render* from the folder tree; it does **not** determine *who is allowed* to see it. Any visitor can request `/dashboard` and the server will render `app/dashboard/page.js`. Authorization must be enforced by a check — a server-side session validation, a middleware redirect, or a layout-level guard — never by file placement.

---

### Chapter Summary

A **route** is a mapping from URL to rendered screen. In the App Router, that mapping is *derived from the folder tree inside `app/`*: each folder is a URL segment, and a folder containing `page.js` becomes a route. `layout.js` wraps its folder and children but is not itself a route. `[id]` folders capture a path segment and pass it as `params.id` (always a string). Query strings handle options; dynamic segments handle identity. `Link` is used for in-app navigation; `<a>` only for external sites. **Folder placement is not authorization.**

## Chapter 6: Creating PicknPay Routes

### 1. Learning Objectives

By the end of this chapter you will be able to:

- Design a complete, sensible route structure for the PicknPay customer frontend.
- Explain *why* each route exists and what its single responsibility is.
- Classify every route as **public**, **authenticated customer**, or **role-restricted**.
- Explain the difference between *route existence* and *route protection*.
- Describe, at the conceptual level, the three mechanisms Next.js offers for protecting a route: middleware, layout-level checks, and per-page server checks.
- Identify which routes should redirect logged-in users away (e.g. `/login` after login) and which should redirect unauthenticated users to login.
- Lay out the `app/` tree that produces the PicknPay URL map.
- Avoid the six most common mistakes when creating a new route.

### 2. Prerequisites

- Chapter 5 complete: you can read a folder tree and predict URLs.
- Chapter 1 complete: you know the dashboard is a hub and every other page is a destination.
- You can read JSX at the level of Chapter 5 §9.

You do **not** need to write a real authentication system in this chapter. We are designing the *shape* of the routes and naming where protection *will* live. The actual implementation of auth is out of scope for this book and depends on your Laravel/Sanctum backend, which must be verified in `D:\picknpay\picknpay-api` before any client-side code assumes its shape.

---

### 3. Conceptual Explanation

A **route structure** is a plan — a small table — that lists every URL the frontend will serve and states, for each one, its purpose, its audience, and how it is protected. You write this plan *before* you write folder trees, because a route without a purpose becomes a home for unrelated features.

The **Shopping Centre Analogy (5-year-old version):** Imagine a mall with three zones. The **promenade** (public zone) is open to anyone walking in: the entrance, the information desk, the registration kiosk. The **shopper wing** (authenticated zone) is behind a turnstile — you must show a receipt (your token) to enter: the concierge desk, the product halls, the shop halls, the service halls, your order history, your profile. The **staff corridor** (role-restricted zone) has a staff badge reader: merchant consoles, ops dashboards. If you put a shopper hall in the promenade by mistake, everyone wanders into it. If you put the concierge desk behind a *locked* door with no turnstile, no one can find it. A route plan is the mall directory plus the security policy for each door.

**Precise technical meaning:** A route structure is the complete list of URL paths the Next.js app serves, each annotated with (a) rendering responsibility, (b) required authentication state, (c) required authorization role, and (d) the redirect behaviour when access conditions fail. In the App Router, existence is enforced by the folder tree; *access* is enforced separately by middleware, layout checks, or per-page server checks.

---

### 4. Why the Concept Exists

- **Single responsibility per URL.** If a page tries to be both listing and detail, it becomes a hydra — every bug fix breaks two features.
- **Predictable navigation.** Users learn patterns: everything under `/products` concerns products. Deep links are guessable.
- **Security must be explicit.** "I put it in the dashboard folder" is not security. The plan forces you to *state* the requirement — public / authenticated / role — and then enforce it.
- **Backend coupling.** Every route corresponds to a backend capability. A well-planned route table doubles as the frontend's contract with Laravel.
- **SEO and shareability.** Public routes (`/`, `/login`, `/register`) should be crawlable and linkable. Authenticated routes should *not* appear in search results.

---

### 5. How It Works Internally (Next.js App Router)

#### 5.1 Existence vs. protection

These are two independent layers:

| Layer | Enforced by | Question answered |
|-------|-------------|-------------------|
| Existence | Folder tree + `page.js` | "Is there a screen at this URL?" |
| Access | Auth check (middleware / layout / page) | "May this visitor see this screen?" |

A URL that *exists* and has *no access check* is **reachable by anyone**. A URL that exists *and* has an access check redirects unauthenticated visitors to `/login` (or shows a 403 for authenticated-but-wrong-role visitors).

**Every route in the plan must state which of these three categories it belongs to:**

- **Public:** anyone, logged in or not.
- **Authenticated customer:** any logged-in customer.
- **Role-restricted:** only certain roles (e.g. merchant, ops). *Not needed for the customer frontend* — the customer frontend only serves customers. But the plan reserves the concept for a future merchant/ops app.

#### 5.2 The three App Router protection mechanisms (overview only)

All three are *conceptual* here; the implementation depends on your Sanctum setup and must be verified.

1. **Middleware (`middleware.js` at the project root, beside `app/`).** Runs on *every* request before routing. Good for wholesale redirects ("every path under `/dashboard`, `/products`, … requires a session cookie; if none, redirect to `/login`"). One place, one policy.
2. **Layout-level checks.** A `layout.js` at the top of an authenticated branch (e.g. `app/dashboard/layout.js`) can read the session and, if absent, call `redirect("/login")`. Protects everything nested under it. Requires the layout to be a Server Component or to use a server-side helper.
3. **Per-page server checks.** Each `page.js` checks its own access. Highest granularity, highest duplication. Use as a backstop, not the primary layer.

**Do not assume the mechanism is implemented.** The book names where protection *belongs*; whether it exists is for you to verify against `D:\picknpay\picknpay-api` and your existing auth state.

#### 5.3 Route creation, in one sentence each

| To create… | Make a folder… | Put a file in it named… |
|------------|----------------|-------------------------|
| A static page | named after the URL segment | `page.js` |
| A detail page | named `[something]` inside the listing folder | `page.js` |
| Shared shell for a branch | at the branch root | `layout.js` |
| A redirect shim | any folder | `page.js` that calls `redirect()` |

We will **not** use `route.js` in the customer frontend. `route.js` creates API endpoints, which belong in the Laravel app, not the Next.js frontend.

---

### 6. When and When Not to Use Each Category of Route

| Category | Use when | Do NOT use when |
|----------|----------|-----------------|
| Public marketing route | The page is for anonymous visitors (landing, login, register) | The page shows customer-specific data |
| Auth-login redirect | Logged-in users reaching `/login` or `/register` | They land there after logout (they must be allowed) |
| Authenticated route | The data is scoped to a logged-in customer | The data is shared with the whole internet |
| Role-restricted route | Only one role may act (e.g. merchant console) | Any logged-in customer may use it |
| Dynamic detail route | The screen is keyed to one record | You are only filtering a list |
| A "catch-all" route (`[...slug]`) | You genuinely need flexible, unknown paths | You have a fixed set of routes (you do) — avoid it |
| A redirect shim page | A URL must exist but should send users elsewhere (e.g. `/account` → `/profile`) | The page has its own UI |

---

### 7. Connections to Other Frontend Concepts

- **Chapter 5:** folder tree → URL map. This chapter *applies* that.
- **Chapter 7:** route groups (`(marketing)`, `(app)`) are how you *organise* the three zones without polluting URLs.
- **Chapter 8:** each `[id]` route in the plan is expanded into a real detail page here.
- **Chapter 9:** the navigation items in the sidebar must link to routes in this plan; if the plan and the sidebar disagree, navigation breaks silently.
- **Chapter 19:** every route's data requirement (products, shops, services, orders) maps to a backend endpoint.

---

### 8. Practical PicknPay Example — the complete route plan

This is the *contract*. Every route below is proposed; none is claimed to exist.

| # | URL | Folder / file | Zone | Responsibility | Data required (backend, hypothetical) |
|---|-----|---------------|------|----------------|----------------------------------------|
| 1 | `/` | `app/page.js` | Public | Landing page: value proposition, category links (Products, Shops, Services, Delivery & Pickup), login/register CTA | None (static) |
| 2 | `/login` | `app/login/page.js` | Public (redirects if already logged in) | Email + password form, error state, "register" link | `POST /login` (Laravel Sanctum, hypothetical) |
| 3 | `/register` | `app/register/page.js` | Public (redirects if already logged in) | Account creation form | `POST /register` (hypothetical) |
| 4 | `/dashboard` | `app/dashboard/page.js` | Authenticated | Customer hub: welcome, search, budget entry, product/shop/service rails, recent orders, notifications | Aggregated: `GET /me/dashboard` (hypothetical) or individual calls |
| 5 | `/products` | `app/products/page.js` | Authenticated | Product listing with filters (category, price, shop, sort) | `GET /products` (hypothetical) |
| 6 | `/products/[id]` | `app/products/[id]/page.js` | Authenticated | Single product: image, price, shop, add-to-cart | `GET /products/:id` (hypothetical) |
| 7 | `/shops` | `app/shops/page.js` | Authenticated | Shop listing with filters (category, area) | `GET /shops` (hypothetical) |
| 8 | `/shops/[id]` | `app/shops/[id]/page.js` | Authenticated | Single shop: profile, product rail, contact | `GET /shops/:id` (hypothetical) |
| 9 | `/services` | `app/services/page.js` | Authenticated | Service listing with filters (type, area) | `GET /services` (hypothetical) |
| 10 | `/services/[id]` | `app/services/[id]/page.js` | Authenticated | Single service: description, provider, contact | `GET /services/:id` (hypothetical) |
| 11 | `/budget` | `app/budget/page.js` | Authenticated | Budget discovery: input an amount, show matching products/shops/services (the marketplace meaning of *budget*, not quotations) | `GET /discover?max=` (hypothetical) |
| 12 | `/orders` | `app/orders/page.js` | Authenticated | Order history with status filters | `GET /orders` (hypothetical) |
| 13 | `/orders/[id]` | `app/orders/[id]/page.js` | Authenticated | Single order: items, status, delivery/pickup details, timeline | `GET /orders/:id` (hypothetical) |
| 14 | `/notifications` | `app/notifications/page.js` | Authenticated | Notification inbox, mark-as-read | `GET /notifications` (hypothetical) |
| 15 | `/profile` | `app/profile/page.js` | Authenticated | View/edit name, phone, email, address | `GET /me`, `PATCH /me` (hypothetical) |
| 16 | `/settings` | `app/settings/page.js` | Authenticated | Notification prefs, language, default pickup/delivery | `GET /me/preferences`, `PATCH /me/preferences` (hypothetical) |

**Zone summary:**

- **Public (3):** `/`, `/login`, `/register`
- **Authenticated (13):** everything else
- **Role-restricted (0):** none in this book's scope. Merchant and ops consoles are a *separate* application and are not part of the customer frontend.

**Redirect rules:**

- `/` → if logged in, offer a "Go to dashboard" button; do not auto-redirect (users may want to re-read the landing page).
- `/login` and `/register` → if *already* logged in, redirect to `/dashboard`.
- Every authenticated route → if *not* logged in, redirect to `/login` **and** preserve the original destination as a query parameter (`/login?next=/orders/9`) so login sends the user back where they were going.

That last rule is the one most beginner apps forget. It matters most on deep links.

---

### 9. Annotated Code Example — the folder tree and two protected routes

We show three files. Everything else in the plan follows the same patterns.

#### 9.1 The `app/` tree

```
app/
├─ layout.js                        ← root layout (must exist in App Router)
├─ page.js                          → / (public)
├─ login/
│  └─ page.js                       → /login (public, redirect if logged in)
├─ register/
│  └─ page.js                       → /register (public, redirect if logged in)
├─ (customer)/                      ← route group; does NOT appear in URL
│  ├─ layout.js                     ← auth guard + shared shell for customer branch
│  ├─ dashboard/
│  │  └─ page.js                    → /dashboard
│  ├─ products/
│  │  ├─ page.js                    → /products
│  │  └─ [id]/
│  │     └─ page.js                 → /products/[id]
│  ├─ shops/
│  │  ├─ page.js                    → /shops
│  │  └─ [id]/
│  │     └─ page.js                 → /shops/[id]
│  ├─ services/
│  │  ├─ page.js                    → /services
│  │  └─ [id]/
│  │     └─ page.js                 → /services/[id]
│  ├─ budget/
│  │  └─ page.js                    → /budget
│  ├─ orders/
│  │  ├─ page.js                    → /orders
│  │  └─ [id]/
│  │     └─ page.js                 → /orders/[id]
│  ├─ notifications/
│  │  └─ page.js                    → /notifications
│  ├─ profile/
│  │  └─ page.js                    → /profile
│  └─ settings/
│     └─ page.js                    → /settings
└─ not-found.js                     ← UI for 404 (optional but recommended)
```

> **Why the `(customer)` route group?** It lets you apply one shared layout (and one auth guard) to *every* authenticated route *without* adding a URL segment. `/dashboard` stays `/dashboard`, not `/customer/dashboard`. Chapter 7 covers route groups in depth; here we only note that they solve exactly this problem.

#### 9.2 A public route that redirects when logged in

```jsx
// app/login/page.js
// Zone: public. If the visitor is already logged in, send them to /dashboard.
// NOTE: the auth check is illustrative and depends on the real Sanctum setup.
import { redirect } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  // Hypothetical: read session from a server-side helper you have verified exists.
  // If your app does not have such a helper yet, this check will simply not run.
  const isLoggedIn = false; // placeholder; replace only after verifying your auth module
  if (isLoggedIn) redirect("/dashboard");

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Log in to PicknPay</h1>
      <form className="mt-6 flex flex-col gap-3">
        <label htmlFor="email" className="text-sm">Email</label>
        <input id="email" name="email" type="email" className="rounded border p-2" required />

        <label htmlFor="password" className="text-sm">Password</label>
        <input id="password" name="password" type="password" className="rounded border p-2" required />

        <button type="submit" className="rounded bg-black p-2 text-white">Log in</button>
      </form>
      <p className="mt-4 text-sm">
        No account? <Link href="/register" className="underline">Register</Link>
      </p>
    </main>
  );
}
```

#### 9.3 The customer branch layout — where protection lives

```jsx
// app/(customer)/layout.js
// Zone: authenticated. Every route nested inside (customer)/ inherits this layout.
// The auth guard belongs HERE, not inside each page.
// NOTE: the check is illustrative; verify against your real Sanctum session helper.
import { redirect } from "next/navigation";
import Link from "next/link";

export default function CustomerLayout({ children }) {
  const isLoggedIn = false; // placeholder; replace only after verifying your auth module
  if (!isLoggedIn) {
    // Preserve the intended destination so login can send the user back.
    // (Real implementation must read the current path — see Chapter 9 on usePathname
    // or the equivalent server-side request headers.)
    redirect("/login?next=/dashboard");
  }

  return (
    <div className="min-h-screen flex">
      <aside className="w-56 border-r p-4">
        <nav className="flex flex-col gap-2 text-sm">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/products">Products</Link>
          <Link href="/shops">Shops</Link>
          <Link href="/services">Services</Link>
          <Link href="/budget">Budget</Link>
          <Link href="/orders">Orders</Link>
          <Link href="/notifications">Notifications</Link>
          <Link href="/profile">Profile</Link>
          <Link href="/settings">Settings</Link>
        </nav>
      </aside>
      <section className="flex-1 p-6">{children}</section>
    </div>
  );
}
```

#### 9.4 A dynamic detail route

```jsx
// app/(customer)/products/[id]/page.js
// Zone: authenticated (guarded by (customer)/layout.js).
// Role: show one product by its id, which arrives as a STRING.
import Link from "next/link";

export default function ProductDetailPage({ params }) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) {
    return <p className="p-6">Invalid product id.</p>;
  }

  return (
    <main className="p-6">
      <Link href="/products" className="text-sm underline">← Back to products</Link>
      <h1 className="mt-2 text-2xl font-bold">Product {id}</h1>
      {/* Real data comes from GET /products/:id — see Chapter 19. */}
    </main>
  );
}
```

---

### 10. Line-by-Line Explanation

**`app/login/page.js`**

| Line | What it does | Why |
|------|--------------|-----|
| `import { redirect } from "next/navigation";` | Imports the server-side redirect helper | `redirect()` in a Server Component aborts rendering and sends the browser elsewhere; it must be used server-side |
| `import Link from "next/link";` | Imports the client-side link | The "Register" link must not cause a full reload |
| `export default function LoginPage()` | Declares the page component | `page.js` must default-export a component |
| `const isLoggedIn = false;` | Placeholder for the real session check | The comment states clearly that this is illustrative — do not ship a hardcoded `false` |
| `if (isLoggedIn) redirect("/dashboard");` | Redirects logged-in users away from login | Logging in twice is confusing; the dashboard is the correct destination |
| `<form ...>` with `<label>` + `<input>` | Accessible form structure | Each `input` has an `htmlFor`/`id` pair (Chapter 21) |
| `<Link href="/register">` | Client-side navigation to register | Same rationale as before |

**`app/(customer)/layout.js`**

| Line | What it does | Why |
|------|--------------|-----|
| `import { redirect } from "next/navigation";` | Server redirect helper | Required for the auth guard |
| `export default function CustomerLayout({ children })` | Declares the layout | Wraps every page under `(customer)/` |
| `const isLoggedIn = false;` | Placeholder session check | The real check is per your Sanctum setup — verify, don't assume |
| `if (!isLoggedIn) redirect("/login?next=/dashboard");` | Guard: unauthenticated visitors leave | Preserves intended destination (though the `next` value here is static — the real version should reflect the current path, Chapter 9) |
| `<aside>` + `<nav>` with `<Link>`s | Shared sidebar | Every authenticated page inherits it — no per-page duplication |
| `{children}` | Renders the active page | The router injects the correct page component |

**`app/(customer)/products/[id]/page.js`**

| Line | What it does | Why |
|------|--------------|-----|
| `export default function ProductDetailPage({ params })` | Receives `params` | `params.id` is the `[id]` segment |
| `const id = Number(params.id);` | Converts the string to a number | `params.id` is always a string; arithmetic requires a number |
| `if (!Number.isFinite(id))` | Rejects `/products/abc` | Clean rejection instead of rendering broken data |
| `<Link href="/products">` | Back link | Client-side nav; no full reload |
| `{/* Real data comes from GET /products/:id */}` | Marks the integration point | Chapter 19 wires this up; until then, mock data |

---

### 11. Common Beginner Mistakes

1. **Assuming folder placement is protection.** Covered in Chapter 5; repeated here because it is the single most damaging mistake. A route inside `(customer)/` with no guard is reachable by anyone.
2. **Protecting *some* authenticated routes and forgetting others.** The `(customer)/layout.js` guard exists so you protect the branch once. Per-page guards drift out of sync.
3. **Forgetting to redirect logged-in users away from `/login` and `/register`.** A logged-in user who bookmarks `/login` should not see a login form.
4. **Forgetting the `next` redirect after login.** Without `/login?next=/orders/9`, a deep-linked unauthenticated customer loses their original destination.
5. **Inventing backend endpoints.** `/api/products` etc. are hypothetical. Confirm they exist in `D:\picknpay\picknpay-api` before wiring `fetch` against them. Assume nothing.
6. **Creating a "catch-all" route (`[...slug]`) "just in case."** You have a fixed route table; catch-alls hide typos instead of exposing them.
7. **Putting `page.js` and `route.js` in the same folder.** They collide. `route.js` creates API endpoints and belongs in Laravel anyway.
8. **Adding the merchant/ops console to the customer app "to save time."** Merchant and ops consoles are a separate application with their own auth and URL space. Do not conflate them.
9. **Overlapping URLs.** If you create `/products/[id]` and `/products/featured` in the same folder, Next resolves static (`featured`) before dynamic (`[id]`) — but the moment you add `/products/new`, you have two bugs waiting to happen. Choose route names that do not collide.

---

### 12. Incorrect vs. Corrected Implementations

#### Mistake A — "If it's in the folder, it's protected"

❌ **Incorrect — layout does no check**

```jsx
// app/(customer)/layout.js
export default function CustomerLayout({ children }) {
  return <div>{children}</div>;   {/* no guard */}
}
```

Anyone can visit `/orders/9` and see a page.

✅ **Corrected — a single guard protects the whole branch**

```jsx
// app/(customer)/layout.js
import { redirect } from "next/navigation";

export default function CustomerLayout({ children }) {
  const isLoggedIn = false; // placeholder — verify your real session helper
  if (!isLoggedIn) redirect("/login?next=/dashboard");
  return <div>{children}</div>;
}
```

#### Mistake B — no redirect-away for logged-in users at `/login`

❌ **Incorrect**

```jsx
// app/login/page.js
export default function LoginPage() {
  return <form>{/* … */}</form>;   {/* logged-in users still see the form */}
}
```

✅ **Corrected**

```jsx
// app/login/page.js
import { redirect } from "next/navigation";

export default function LoginPage() {
  const isLoggedIn = false; // placeholder
  if (isLoggedIn) redirect("/dashboard");
  return <form>{/* … */}</form>;
}
```

#### Mistake C — missing `next` redirect

❌ **Incorrect**

```jsx
// app/(customer)/layout.js
import { redirect } from "next/navigation";
export default function CustomerLayout({ children }) {
  const isLoggedIn = false;
  if (!isLoggedIn) redirect("/login");    // original destination is lost
  return <div>{children}</div>;
}
```

✅ **Corrected (sketch)** — read the current path server-side, encode it into `next`, and re-validate on the login page before honouring it. The exact mechanism depends on your auth helper; Chapter 9 covers `usePathname` for the client side.

```jsx
// app/(customer)/layout.js  — corrected sketch
import { redirect } from "next/navigation";

export default function CustomerLayout({ children }) {
  const isLoggedIn = false; // placeholder
  if (!isLoggedIn) {
    // TODO (Chapter 9): compute the current path and pass it as `next`.
    redirect("/login?next=/dashboard");   // at minimum, land somewhere sensible
  }
  return <div>{children}</div>;
}
```

#### Mistake D — inventing endpoints

❌ **Incorrect**

```jsx
// app/(customer)/products/page.js
export default async function ProductsPage() {
  const res = await fetch("http://127.0.0.1:8000/api/products");  // does this exist?
  const products = await res.json();
  return <pre>{JSON.stringify(products, null, 2)}</pre>;
}
```

If `/api/products` does not exist, or returns a different shape, the page breaks silently in ways beginners blame on Next.js.

✅ **Corrected — mock first, wire later**

```jsx
// app/(customer)/products/page.js
// Data source: mock. Replace with a verified backend call in Chapter 19.
const MOCK_PRODUCTS = [
  { id: 125, name: "Maize flour 2kg", price: 130 },
  { id: 126, name: "Cooking oil 1L", price: 320 },
];

export default function ProductsPage() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Products</h1>
      <ul className="mt-4 flex flex-col gap-2">
        {MOCK_PRODUCTS.map((p) => (
          <li key={p.id}>{p.name} — KES {p.price}</li>
        ))}
      </ul>
    </main>
  );
}
```

The comment `Data source: mock` is mandatory until you have verified the endpoint. This is the concrete meaning of "clearly distinguish mock from backend-integrated."

---

### 13. Diagram

```
                       Zone map
                       ────────
PUBLIC                     AUTHENTICATED CUSTOMER           ROLE-RESTRICTED
──────                     ─────────────────────            ───────────────
/                          /dashboard                        (out of scope —
/login ─── redirect ───►   /products → /products/[id]        separate app)
/register ─ redirect ──►   /shops    → /shops/[id]
                           /services → /services/[id]
                           /budget
                           /orders   → /orders/[id]
                           /notifications
                           /profile
                           /settings
                                 │
                                 ▼
                    guarded by  app/(customer)/layout.js
                                 │
                    ┌────────────┴────────────┐
                    │                         │
            unauthenticated?           authenticated?
                    │                         │
                    ▼                         ▼
           redirect /login?next=…       render the page
                    │
                    ▼
              after login:
           honour `next` and go back


Folder → URL (short form)
─────────────────────────
app/(customer)/products/[id]/page.js   →   /products/[id]      (group is invisible)
app/(customer)/orders/page.js          →   /orders
app/login/page.js                      →   /login
app/page.js                            →   /
```

---

### 14. Exercises

1. **Fill the plan.** For each of these routes, state its zone (public / authenticated / role-restricted), its redirect behaviour on failure, and one interaction it must support:
   - a) `/budget`
   - b) `/register`
   - c) `/orders/[id]`

2. **Predict the URL.** Given this tree, write every URL that the app serves:
   ```
   app/
   ├─ page.js
   ├─ login/page.js
   └─ (customer)/
      ├─ layout.js
      ├─ dashboard/page.js
      ├─ products/
      │  ├─ page.js
      │  └─ [id]/page.js
      └─ orders/page.js
   ```

3. **Fix the guard.** This layout exists but is not protecting anything. Explain why in one sentence, then rewrite it:
   ```jsx
   export default function CustomerLayout({ children }) {
     return <div>{children}</div>;
   }
   ```

4. **Choose a mechanism.** For each requirement, say whether it belongs in middleware, a layout, or a page:
   - a) "Every authenticated route redirects to `/login` if there is no session."
   - b) "The `/login` page redirects to `/dashboard` if the user is already logged in."
   - c) "The `/orders/[id]` page must show a 403 UI if the order belongs to another customer."

5. **Spot the collision.** Two files are placed in the same folder:
   ```
   app/(customer)/products/featured/page.js
   app/(customer)/products/[id]/page.js
   ```
   What URL does `/products/featured` resolve to, and why? What would break if you later add `/products/new`?

---

### 15. Knowledge-Check Questions

1. What are the three zone categories for routes in the PicknPay customer frontend?
2. Why is `app/(customer)/layout.js` the correct place for the auth guard, rather than every page?
3. What does the `next` query parameter on `/login` accomplish?
4. Why should a logged-in user be redirected away from `/login` and `/register`?
5. What is the difference between route *existence* and route *protection*?
6. Name the three mechanisms Next.js offers for protecting a route (conceptually).
7. Why is `route.js` not used in this customer frontend?
8. What is a "catch-all" route, and why do we avoid it here?
9. Where does a dynamic detail route get its `id` value from?
10. Why must every proposed backend endpoint be verified against `D:\picknpay\picknpay-api` before use?

---

### 16. Chapter Assessment

**Part A (10 points).** Reproduce the 16-row route plan from §8, but change one row: replace `/settings` with a **new** authenticated route `/support` (a help/contact page). State its responsibility, required data, zone, and redirect behaviour.

**Part B (10 points).** Draw the `app/` folder tree that produces exactly these URLs:
`/`, `/login`, `/register`, `/dashboard`, `/products`, `/products/[id]`, `/shops`, `/shops/[id]`, `/orders`, `/orders/[id]`.
Use a single route group for the authenticated branch. Mark in comments which files are guards vs pages.

**Part C (5 points).** Explain in a paragraph *why* "put it in `(customer)/`" is not, by itself, a security guarantee. Name the mechanism that actually enforces access.

**Part D (5 points).** Identify the two bugs in this snippet, and write the corrected version:

```jsx
// app/(customer)/products/[id]/page.js
import Link from "next/link";

export default function ProductDetailPage({ params }) {
  return (
    <div>
      <a href="/products">Back</a>
      <p>Next id: {params.id + 1}</p>
    </div>
  );
}
```

---

### Solutions to selected exercises and assessment

**§14.1**

- a) `/budget`: **authenticated**. Redirect to `/login?next=/budget` when unauthenticated. Must support entering an amount and viewing matched products/shops/services — *not* quotations.
- b) `/register`: **public**, with redirect-away to `/dashboard` if already logged in. Must support account creation and inline field validation.
- c) `/orders/[id]`: **authenticated** *and* must verify the order belongs to the current customer; otherwise show a "not found / not yours" UI (don't leak existence). Must support item list, status timeline, delivery/pickup details.

**§14.2** URLs: `/`, `/login`, `/dashboard`, `/products`, `/products/[id]`, `/orders`. Note `(customer)` does not appear; `layout.js` is not a route.

**§14.3** It renders children with no access check, so any visitor reaches authenticated pages. Corrected:

```jsx
import { redirect } from "next/navigation";

export default function CustomerLayout({ children }) {
  const isLoggedIn = false; // placeholder — verify real session
  if (!isLoggedIn) redirect("/login?next=/dashboard");
  return <div>{children}</div>;
}
```

**§14.4** a) Layout (branch-wide guard) · b) Page (or middleware, but page is fine; it's a local concern) · c) Page (record-level authorization must run per record; middleware can't see which order).

**§14.5** `/products/featured` resolves to the **static** `featured/page.js`, because Next matches static segments before dynamic ones. Adding `/products/new` is fine on its own, but if you had *also* added `/products/[id]` intending `[id]` to catch everything, `new` would be shadowed. Static beats dynamic — by design, and a common source of confusion.

**§16 Part C solution outline:** The route group changes only the folder structure, not the access rules. It is a directory the Next.js compiler uses to *organise* files and to share a layout. It has no security effect by itself. Access is enforced by whatever *runs* at request time — middleware, a layout-level server check, or a page-level server check — that inspects the session and redirects. Without such a check, a page inside `(customer)/` is as reachable as one in `app/`.

**§16 Part D solution:**

```jsx
import Link from "next/link";

export default function ProductDetailPage({ params }) {
  const id = Number(params.id);                 // correction 1: "125" → 125
  return (
    <div>
      <Link href="/products">Back</Link>        {/* correction 2: client-side nav */}
      <p>Next id:

      ## Chapter 7: Route Groups and Nested Layouts

### 1. Objectives
- Use `(name)` folders to share layouts without changing URLs.
- Place guards and shared shells in nested layouts.
- Avoid route collisions and misused groups.

### 2. Prerequisites
Chapters 5–6. You can predict URLs from a folder tree.

### 3. Core Concept
`(customer)` = folder used for organisation + shared layout, **invisible in the URL**. `layout.js` at any depth wraps every page and layout beneath it.

**Mall analogy:** the "Staff Only" room — real, useful, not on the customer directory. A nested layout is a section entrance everyone walks through.

### 4. Why It Exists
- Share one authenticated shell across many routes without a `/app/...` URL prefix.
- Layouts persist across navigation (sidebar doesn't re-mount).

### 5. How It Works
For `/orders/9`:
```
app/layout.js               (root — <html><body>)
app/(customer)/layout.js    (guard + sidebar)
app/(customer)/orders/[id]/page.js
```
`children` passes each layer down. `(customer)` is dropped from the URL: `(customer)/dashboard/page.js` → `/dashboard`.

**Collisions:** two routes producing the same URL = build error. **Static beats dynamic:** `products/featured/page.js` shadows `products/[id]/page.js` for `/products/featured`.

### 6. When to Use / Not Use
| Use group | Don't use group |
|---|---|
| Shared layout across many routes | One child, no shared shell |
| Separate public/auth zones without URL prefix | Trying to secure a route (it does not) |

| Use nested layout | Don't use nested layout |
|---|---|
| Shared sidebar/header | Only one page uses it |
| Branch-wide guard | Per-record check (page level) |

### 7. Connections
- Ch. 6: `(customer)/layout.js` **is** a nested layout.
- Ch. 9: sidebar links live here.
- Ch. 22: keep layouts server-side; extract interactive bits as client components.

### 8. PicknPay Tree
```
app/
├─ layout.js                  ← root: <html>, <body>, globals
├─ page.js                    → /
├─ login/page.js              → /login
├─ register/page.js           → /register
├─ not-found.js               ← 404
└─ (customer)/
   ├─ layout.js               ← guard + sidebar
   ├─ dashboard/page.js       → /dashboard
   ├─ products/page.js        → /products
   ├─ products/[id]/page.js   → /products/[id]
   ├─ shops/page.js           → /shops
   ├─ shops/[id]/page.js      → /shops/[id]
   ├─ services/page.js        → /services
   ├─ services/[id]/page.js   → /services/[id]
   ├─ budget/page.js          → /budget
   ├─ orders/page.js          → /orders
   ├─ orders/[id]/page.js     → /orders/[id]
   ├─ notifications/page.js   → /notifications
   ├─ profile/page.js         → /profile
   └─ settings/page.js        → /settings
```

### 9. Code

```jsx
// app/layout.js
import "./globals.css";
export const metadata = { title: "PicknPay" };
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-white text-gray-900">{children}</body>
    </html>
  );
}
```

```jsx
// app/(customer)/layout.js
import { redirect } from "next/navigation";
import Link from "next/link";

export default function CustomerLayout({ children }) {
  const isLoggedIn = false; // placeholder — verify real session
  if (!isLoggedIn) redirect("/login?next=/dashboard");

  return (
    <div className="min-h-screen flex">
      <aside className="w-56 border-r p-4">
        <nav className="flex flex-col gap-2 text-sm">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/products">Products</Link>
          <Link href="/shops">Shops</Link>
          <Link href="/services">Services</Link>
          <Link href="/budget">Budget</Link>
          <Link href="/orders">Orders</Link>
          <Link href="/notifications">Notifications</Link>
          <Link href="/profile">Profile</Link>
          <Link href="/settings">Settings</Link>
        </nav>
      </aside>
      <section className="flex-1 p-6">{children}</section>
    </div>
  );
}
```

**Line-by-line:**
- `redirect()` runs server-side, before child pages — the guard.
- `{children}` = next layer down (page or deeper layout).
- Sidebar `Link`s persist across navigation — layout is reused.
- Root layout owns `<html>`/`<body>`; no other layout may.

### 10. Common Mistakes
1. Treating `(customer)` as protection. It's not.
2. `<html>`/`<body>` in a non-root layout.
3. Group with one child → unnecessary layer.
4. Duplicate URL segments across groups → build error.
5. `"use client"` on the customer layout → breaks server-side guard.
6. Adding a `key` to a layout → re-mounts on every nav.
7. Merchant/ops routes shoved into the customer app.

### 11. Incorrect vs Corrected
**Collision**
❌ `(a)/about/page.js` + `(b)/about/page.js` → build error.
✅ Rename one or delete one.

**Guard placement**
❌ Guard copy-pasted in every page.
✅ One guard in `(customer)/layout.js`.

**`"use client"` on layout**
❌ `"use client"; export default function CustomerLayout(...)`
✅ Drop it. Keep guard server-side; interactive widgets → separate client component.

**`<html>` nesting**
❌ `<html>` in `(customer)/layout.js`
✅ Only in `app/layout.js`.

### 12. Diagram
```
/orders/9
  ↓
app/layout.js ──► <html><body>
  ↓ children
app/(customer)/layout.js ──► guard + sidebar
  ↓ children
app/(customer)/orders/[id]/page.js ──► <h1>Order 9</h1>

URL: (customer) is dropped → /dashboard, not /customer/dashboard
```

### 13. Exercises
1. Which files render `/products/125`, in what order?
2. What URL does `app/(marketing)/about/page.js` produce?
3. `(a)/contact/page.js` + `(b)/contact/page.js` → what happens? Fix it.
4. `/help` — inside or outside `(customer)/`? One sentence.
5. Remove the unnecessary group: `app/(extra)/dashboard/page.js` (only child).

### 14. Knowledge Checks
1. What do parentheses do to the URL?
2. Where must `<html>` live?
3. Why a guard in the layout, not the page?
4. What happens on duplicate URLs?
5. Does the sidebar re-mount on `/dashboard` → `/orders`? Why?
6. Nested routes vs nested layouts — difference?

### 15. Assessment
**A (10).** Annotate each `layout.js` in the tree: purpose, what it wraps, server vs client.
**B (10).** Write the customer layout without a guard; then with one. One sentence on the security difference.
**C (5).** Why is a route group neither necessary nor sufficient for security?

### Answer Key
**13.1** `app/layout.js` → `app/(customer)/layout.js` → `products/[id]/page.js`.
**13.2** `/about`.
**13.3** Build error; rename one.
**13.4** Outside (public support) unless login required.
**13.5** Delete `(extra)`: `app/dashboard/page.js`.
**15.C** Groups only organise files. Access is enforced at request time by middleware/guard — not by folder name.


## Chapter 8: Dynamic Routes

### 1. Objectives
- Create and read dynamic route segments (`[id]`).
- Fetch the correct record from the URL parameter.
- Handle invalid IDs, missing records, and not-found states.
- Link between list and detail pages without hardcoding.

### 2. Prerequisites
Chapters 5–7. You can read a folder tree and place guards.

### 3. Core Concept
`app/products/[id]/page.js` matches **any** single segment: `/products/1`, `/products/125`, `/products/abc`. The captured value is passed as `params.id`. It is **always a string**.

**Mall analogy:** shelf numbers. One corridor of shelves, many shelf numbers — the corridor (`/products`) is the same; the shelf number (`[id]`) decides which item.

### 4. Why It Exists
Marketplaces are made of records — products, shops, services, orders. One detail page per record would be unmaintainable. A single dynamic page, parameterised by ID, handles them all.

### 5. How It Works
- Folder name in brackets → dynamic segment.
- `params` is a prop passed to `page.js` (and `layout.js`).
- Value is a string — convert before arithmetic or comparison.
- `generateStaticParams` (optional) pre-renders known IDs at build time; skip unless you have a fixed set.

```jsx
export default function ProductPage({ params }) {
  // params.id === "125" when URL is /products/125
}
```

### 6. When to Use / Not Use
| Use dynamic route | Don't use dynamic route |
|---|---|
| Screen keyed to one record (product/shop/service/order) | Only filtering a list (use query params) |
| IDs are stable identifiers | Path encodes an action (use a static route) |

### 7. Connections
- Ch. 9: link to `/products/${id}` with `<Link>`.
- Ch. 15: this page becomes a real detail screen.
- Ch. 19: fetch `GET /products/:id` (hypothetical — verify backend).

### 8. PicknPay Detail Routes
```
/products/[id]   → product detail
/shops/[id]      → shop detail
/services/[id]   → service detail
/orders/[id]     → order detail
```

### 9. Code — a full detail page

```jsx
// app/(customer)/products/[id]/page.js
import Link from "next/link";
import { notFound } from "next/navigation";

// Mock data — replace with GET /products/:id in Chapter 19.
const MOCK = {
  125: { id: 125, name: "Maize flour 2kg", price: 130, shop: "Mama Njeri Store" },
  126: { id: 126, name: "Cooking oil 1L", price: 320, shop: "QuickMart" },
};

export default function ProductDetailPage({ params }) {
  const id = Number(params.id);
  if (!Number.isFinite(id)) notFound();     // /products/abc → 404

  const product = MOCK[id];
  if (!product) notFound();                 // valid number, no record → 404

  return (
    <main className="p-6">
      <Link href="/products" className="text-sm underline">← Back to products</Link>
      <h1 className="mt-2 text-2xl font-bold">{product.name}</h1>
      <p className="text-gray-600">{product.shop}</p>
      <p className="mt-2 text-lg">KES {product.price}</p>
    </main>
  );
}
```

**Line-by-line:**
- `Number(params.id)` — converts `"125"` → `125`; string arithmetic would break.
- `!Number.isFinite(id)` — rejects `/products/abc`.
- `notFound()` — renders the nearest `not-found.js`, returns the correct 404 status.
- `MOCK[id]` — lookup by numeric key; missing → `undefined`.
- Second `notFound()` — the record doesn't exist.
- `<Link href="/products">` — client-side back link.

### 10. Common Mistakes
1. Treating `params.id` as a number (`params.id === 125` is always false).
2. Not handling `abc` → renders broken content.
3. Not handling missing record → blank page instead of 404.
4. Using `if (!product) return null;` — the user sees nothing.
5. Forgetting to fetch server-side when data is real (Ch. 19).
6. Building links manually with `<a href>` → full reload.
7. Passing `id` into a client component without `"use client"` on that component.
8. Assuming the URL is protected because the folder is under `(customer)/` (Ch. 6).

### 11. Incorrect vs Corrected

**String arithmetic**
❌ `params.id + 1` → `"1251"`
✅ `Number(params.id) + 1` → `126`

**Silent failure**
❌ `if (!product) return null;`
✅ `if (!product) notFound();`

**Non-numeric ID**
❌ `const p = MOCK[params.id]` — works, but leaves `/products/abc` silent.
✅ Validate with `Number.isFinite` and `notFound()`.

**Manual link**
❌ `<a href={`/products/${p.id}`}>View</a>`
✅ `<Link href={`/products/${p.id}`}>View</Link>`

### 12. Diagram
```
URL: /products/125
        │
        ▼
params.id = "125"    (string)
        │
   Number → 125
        │
   not finite? → notFound()
        │
   lookup(125) → product?
        │ no  → notFound()
        │ yes → render
```

### 13. Exercises
1. Create `app/(customer)/shops/[id]/page.js` using the same pattern.
2. What does `params.id` equal for `/orders/9`?
3. Add a `/products/[id]/reviews/page.js` — what URL does it produce?
4. Fix: `if (params.id === 125) { /* … */ }`
5. Make `/products/abc` show the 404 page.

### 14. Knowledge Checks
1. What does `[id]` mean in a folder name?
2. What type is `params.id`?
3. What does `notFound()` do?
4. When should you use a dynamic route instead of a query parameter?
5. How do you link to `/products/125` from a list?
6. What happens if two `[id]`-style folders nest (`/a/[x]/[y]`)?

### 15. Assessment
**A (10).** Build the four detail pages (`products`, `shops`, `services`, `orders`) using the pattern above; each shows at least name + one detail + back link.
**B (5).** Explain why `params.id === 125` never matches.
**C (5).** Write the two `notFound()` guards and explain what each catches.

### Answer Key
**13.2** `"9"`.
**13.3** `/products/[id]/reviews`.
**13.4** Convert: `const id = Number(params.id); if (id === 125) { /* … */ }`.
**13.5** `Number.isFinite(Number(params.id))` guard + `notFound()`.
**15.B** `params.id` is always a string; `===` requires matching types.
**15.C** First catches non-numeric IDs; second catches numeric IDs with no matching record.

## Chapter 9: Navigation

### 1. Objectives
Use `Link`, `useRouter`, `usePathname`, `useSearchParams` correctly; build sidebar/mobile nav; handle post-login and post-logout redirects.

### 2. Prerequisites
Chapters 5–8.

### 3. Core Concept
The App Router gives you client-side navigation without full page reloads. `Link` for declared links, `useRouter` for programmatic navigation, `usePathname` for active state, `useSearchParams` for filters.

**Mall analogy:** corridors with moving walkways. `Link` is a walkway anyone may step onto. `useRouter` is the staff shortcut — only taken on a trigger (login success, logout).

### 4. Why It Exists
Full-page reloads kill state and feel slow. Declarative navigation keeps the app snappy and lets you highlight the current section.

### 5. How It Works
- `<Link href>` — client-side nav, prefetches on hover.
- `router.push("/x")` — programmatic; use after an event (login, form submit).
- `router.replace("/x")` — same, but doesn't add a history entry (use after logout).
- `router.back()` — history back.
- `usePathname()` — returns `/orders/9`; use `pathname.startsWith("/orders")` for active indicator.
- `useSearchParams()` — read `?sort=price`.
- Hooks that read browser state require `"use client"` at top of file.

### 6. Use / Don't Use
| Use `Link` | Use `router.push` |
|---|---|
| User clicks a visible link | Navigate in response to a side effect (login success) |

| Use `usePathname` | Use `useSearchParams` |
|---|---|
| Highlight the current section | Read/respond to filters, pagination |

### 7. Connections
- Ch. 7: sidebar lives in `(customer)/layout.js`.
- Ch. 17: active-link state is derived from `pathname`, not `useState`.
- Ch. 19: after login, `router.push(next ?? "/dashboard")`.

### 8. PicknPay Example — sidebar with active state

```jsx
// components/layout/Sidebar.jsx
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/dashboard", "Dashboard"],
  ["/products", "Products"],
  ["/shops", "Shops"],
  ["/services", "Services"],
  ["/budget", "Budget"],
  ["/orders", "Orders"],
  ["/notifications", "Notifications"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-56 border-r p-4">
      <nav className="flex flex-col gap-2 text-sm">
        {LINKS.map(([href, label]) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={active ? "font-semibold text-black" : "text-gray-600"}
              aria-current={active ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
```

**Line-by-line:**
- `"use client"` — required because `usePathname` reads the browser URL.
- `LINKS` — one source of truth for sidebar items.
- `pathname === href || pathname.startsWith(href + "/")` — marks `/orders` active when on `/orders/9`.
- `aria-current="page"` — accessible active indicator.
- `key` — React requires stable keys for lists.

### 9. Common Mistakes
1. `usePathname` / `useSearchParams` in a Server Component → build error. Add `"use client"`.
2. Using `<a>` for internal navigation.
3. Using `router.push("/dashboard")` on every page load — that's a redirect, use `redirect()` server-side.
4. Reading `searchParams` but ignoring missing keys → `null` errors.
5. Marking active with `===` only → `/orders/9` doesn't light up.
6. Forgetting `router.replace` after logout → back button returns to a dead page.

### 10. Incorrect vs Corrected

**Active state**
❌ `pathname === href` only.
✅ `pathname === href || pathname.startsWith(href + "/")`.

**Post-login redirect**
❌ `window.location.href = "/dashboard";` — full reload, loses token in memory.
✅ `router.push(next ?? "/dashboard");`

**Logout**
❌ `router.push("/login");`
✅ `router.replace("/login");`

### 11. Diagram
```
Dashboard sidebar (persistent)
  /dashboard  /products  /shops  /services  /budget  /orders  …

URL change → usePathname() updates → active link recolours
Nav action:
  Click    → <Link>
  Post-login → router.push(next ?? "/dashboard")
  Logout   → router.replace("/login")
```

### 12. Exercises
1. Add a "Services" active state that also lights up on `/services/[id]`.
2. Why does `/orders/9` not highlight `/orders` with `===`?
3. Replace `<a href="/profile">` with the correct primitive.
4. After login, redirect to `?next=` if present, else `/dashboard`.

### 13. Knowledge Checks
1. When do you need `"use client"`?
2. Difference between `push` and `replace`?
3. What does `usePathname()` return on `/orders/9`?
4. Why `aria-current`?

### 14. Assessment
**A (10).** Convert the sidebar into a client component with active highlighting; wire it into `(customer)/layout.js`.
**B (5).** Explain the difference between `Link` and `router.push`.

### Answer Key
**12.2** `===` requires exact match; `/orders/9 !== /orders`.
**12.3** `<Link href="/profile">`.
**14.B** `Link` is declarative (user clicks); `router.push` is imperative (event-triggered).

---

## Chapter 10: Understanding React Components

### 1. Objectives
Write function components, JSX, props, children, conditional rendering, list rendering with keys, event handlers.

### 2. Prerequisites
Ch. 5–9. Basic JS (functions, arrow functions, arrays).

### 3. Core Concept
A component is a **function that returns JSX**. It may accept a `props` object and use `props.children`. Components compose — small components combined into larger ones.

**Mall analogy:** reusable shelves. One shelf design, many instances, each stocked with different items (props).

### 4. Why It Exists
Duplicated markup drifts out of sync. Components are the unit of reuse, the unit of testing, and the unit of state.

### 5. How It Works
- Function name must start with a capital letter.
- Returns one root element (or `<>...</>` fragment).
- JSX expressions: `{expr}` — anything that evaluates to a value.
- Props are read-only; never mutate them.
- Lists need a stable `key` (usually `id`, never `index`).

### 6. Use / Don't Use
| Extract a component | Keep inline |
|---|---|
| Reused ≥2 places | Used once |
| Has its own state | Purely static |
| Named concept (ProductCard) | Anonymous markup |

### 7. Connections
Ch. 12 (catalogue), Ch. 13 (folders), Ch. 17 (state).

### 8. Example — smallest useful components

```jsx
// components/ui/Badge.jsx
export default function Badge({ children, tone = "neutral" }) {
  const cls = {
    neutral: "bg-gray-100 text-gray-800",
    success: "bg-green-100 text-green-800",
    warning: "bg-yellow-100 text-yellow-800",
  }[tone];
  return <span className={`inline-block rounded px-2 py-0.5 text-xs ${cls}`}>{children}</span>;
}
```

```jsx
// components/products/ProductCard.jsx
import Link from "next/link";
import Badge from "@/components/ui/Badge";

export default function ProductCard({ product }) {
  return (
    <Link href={`/products/${product.id}`} className="block rounded border p-4 hover:shadow">
      <h3 className="font-semibold">{product.name}</h3>
      <p className="text-sm text-gray-600">KES {product.price}</p>
      {product.cheap && <Badge tone="success">Budget-friendly</Badge>}
    </Link>
  );
}
```

```jsx
// usage — list with keys
{products.map((p) => <ProductCard key={p.id} product={p} />)}
```

**Line-by-line:**
- `{ children, tone = "neutral" }` — destructured props with a default.
- Object lookup by `tone` — cleaner than a long ternary.
- `product` is a single prop holding an object; destructure further inside if needed.
- `key={p.id}` — React uses it to track list items; never `key={index}` for mutable lists.

### 9. Common Mistakes
1. `key={index}` when items can reorder → state bugs.
2. Mutating `props.product.name = "x"`.
3. Missing `return` in arrow functions with braces.
4. Returning multiple roots without a fragment.
5. Lowercase component name → treated as an HTML tag.
6. Missing `key` → React warning, unpredictable updates.

### 10. Incorrect vs Corrected

**Key**
❌ `{products.map((p, i) => <ProductCard key={i} ... />)}`
✅ `{products.map((p) => <ProductCard key={p.id} ... />)}`

**Fragment**
❌ `return <h3>…</h3><p>…</p>;`
✅ `return <><h3>…</h3><p>…</p></>;`

**Capital**
❌ `function productCard(...)` used as `<productCard />`
✅ `function ProductCard(...)`

### 11. Diagram
```
ProductCard(props = { product })
  ↓
  <Link href="/products/125">
    <h3>Maize flour</h3>
    <Badge tone="success">Budget</Badge>
  </Link>
```

### 12. Exercises
1. Build a `Button` with `children` and `variant`.
2. Render `products` in a grid; use `key={p.id}`.
3. Conditionally show "Out of stock" when `stock === 0`.

### 13. Knowledge Checks
1. What is a component?
2. Why is `key` needed?
3. Can you mutate `props`?
4. What is `children`?

### 14. Assessment
**A (10).** Build `ShopCard` and `ServiceCard` with the same pattern as `ProductCard`.
**B (5).** Explain why the function name must be capitalised.

### Answer Key
**13.2** To identify list items across renders, preserving their state.
**13.3** No.
**14.B** Lowercase is interpreted as an HTML tag; uppercase marks a component.

---

## Chapter 11: Designing a Component Architecture

### 1. Objectives
Classify components (page, layout, feature, shared, UI). Choose responsibilities. Avoid giant and over-fragmented components.

### 2. Prerequisites
Ch. 10.

### 3. Core Concept
A component has one reason to change. That reason defines its layer.

| Layer | Responsibility | Example |
|---|---|---|
| Page | Route entry; composes features | `app/(customer)/products/page.js` |
| Layout | Persistent shell | `(customer)/layout.js` |
| Feature | A whole UI concept tied to data | `ProductGrid` |
| Shared | Cross-feature UI with domain meaning | `ProductCard`, `OrderCard` |
| UI | Domain-agnostic primitive | `Button`, `Input`, `Badge`, `Card` |

### 4. Why It Exists
Layers separate *what changes together*. UI changes when design changes; feature changes when business changes; pages change when routes change.

### 5. How It Works
- Feature components **fetch or receive** domain data and render with UI primitives.
- UI primitives **never import domain modules**.
- Pages **never contain markup** — they compose features.

**Mall analogy:** UI = shelf design. Shared = a stocked display unit. Feature = a whole aisle display. Page = the entrance to that aisle. Layout = the aisle itself.

### 6. Use / Don't Use
| Split further | Merge back |
|---|---|
| Mixed concerns (fetch + style + state) | Two components always rendered together and never reused |
| Reuse ≥2 | Single-use, trivially short |

### 7. Connections
Ch. 12 (the actual components), Ch. 13 (folder layout), Ch. 14 (pages compose).

### 8. Example — layered composition

```jsx
// Feature: products/ProductGrid.jsx
import ProductCard from "@/components/products/ProductCard";

export default function ProductGrid({ products }) {
  if (!products.length) return <EmptyState label="No products yet" />;
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => (
        <li key={p.id}><ProductCard product={p} /></li>
      ))}
    </ul>
  );
}
```

```jsx
// Page: app/(customer)/products/page.js
import ProductGrid from "@/components/products/ProductGrid";
import { MOCK_PRODUCTS } from "@/lib/mock/products";

export default function ProductsPage() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Products</h1>
      <div className="mt-6"><ProductGrid products={MOCK_PRODUCTS} /></div>
    </main>
  );
}
```

**Line-by-line:**
- `ProductGrid` handles layout + empty state — no data fetching, so it's pure and reusable.
- `ProductsPage` composes: heading + grid. When the backend is ready, only this file changes (add `fetch`), not `ProductGrid`.

### 9. Common Mistakes
1. Fetching in a shared component (`ProductCard` calls `fetch` — wrong layer).
2. Page containing markup instead of composition.
3. UI component importing `Product`.
4. Splitting a 3-line component into a file "for cleanliness".

### 10. Incorrect vs Corrected

**Wrong layer**
❌ `ProductCard` calls `fetch('/api/products/125')`.
✅ `ProductCard({ product })` receives it. Fetch at page/feature level.

**Oversplit**
❌ `ProductTitle.jsx`, `ProductPrice.jsx`, `ProductImage.jsx` — each 1 line.
✅ One `ProductCard.jsx` with sub-elements inline.

### 11. Diagram
```
Page
 └─ Feature
     └─ Shared  (ProductCard)
         └─ UI  (Badge)
```

### 12. Exercises
1. Classify 5 PicknPay components by layer.
2. Refactor a page that contains `<div>`/`<span>` markup into a feature + UI split.

### 13. Knowledge Checks
1. What determines a component's layer?
2. Where does data fetching happen?
3. Why can't UI import domain modules?

### 14. Assessment
**A (10).** Draw a component dependency diagram for the dashboard (Welcome, Search, ProductRail, OrderSummary, NotificationItem).

---

## Chapter 12: Building Reusable Components

### 1. Objectives
Build and explain the required component catalogue: Button, Input, SearchBar, Card, Badge, Avatar, Modal, Dropdown, NavLink, Sidebar, Header, ProductCard, ShopCard, ServiceCard, OrderCard, NotificationItem, Skeleton, EmptyState.

### 2. Prerequisites
Ch. 10–11.

### 3. Pattern (same for all)
For each component answer: **responsibility → props → reuse → styling → mistakes.**

### 4. UI primitives

```jsx
// components/ui/Button.jsx
const STYLES = {
  primary: "bg-black text-white hover:bg-gray-800",
  ghost: "border text-gray-800 hover:bg-gray-50",
};
export default function Button({ variant = "primary", className = "", ...rest }) {
  return (
    <button
      className={`rounded px-3 py-2 text-sm transition ${STYLES[variant]} ${className}`}
      {...rest}
    />
  );
}
```
Props: `variant`, `className`, all native button props. Mistakes: no `type="button"` default → form submit by accident; instead spread `...rest` and set type in callers.

```jsx
// components/ui/Input.jsx
export default function Input({ label, id, error, ...rest }) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label htmlFor={id} className="text-sm">{label}</label>}
      <input id={id} aria-invalid={!!error} className="rounded border p-2" {...rest} />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
```
Props: `label`, `id`, `error` + native input props. Mistakes: no `htmlFor` → a11y fail; missing `id`.

```jsx
// components/ui/Card.jsx
export default function Card({ children, className = "" }) {
  return <div className={`rounded-lg border p-4 ${className}`}>{children}</div>;
}
```

```jsx
// components/ui/Badge.jsx — see Ch. 10
```

```jsx
// components/ui/Avatar.jsx
export default function Avatar({ src, name, size = 32 }) {
  return src ? (
    <img src={src} alt={name} width={size} height={size}
         className="rounded-full object-cover" />
  ) : (
    <span className="inline-flex items-center justify-center rounded-full bg-gray-200"
          style={{ width: size, height: size }} aria-label={name}>
      {name?.[0]?.toUpperCase() ?? "?"}
    </span>
  );
}
```

```jsx
// components/ui/Skeleton.jsx
export default function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded bg-gray-200 ${className}`} aria-hidden="true" />;
}
```

```jsx
// components/ui/EmptyState.jsx
export default function EmptyState({ label, action }) {
  return (
    <div className="rounded-lg border border-dashed p-8 text-center text-gray-500">
      <p>{label}</p>
      {action}
    </div>
  );
}
```

### 5. Composite components

```jsx
// components/products/ProductCard.jsx — see Ch. 10
// components/shops/ShopCard.jsx
import Link from "next/link";
export default function ShopCard({ shop }) {
  return (
    <Link href={`/shops/${shop.id}`} className="block rounded border p-4 hover:shadow">
      <h3 className="font-semibold">{shop.name}</h3>
      <p className="text-sm text-gray-600">{shop.area}</p>
    </Link>
  );
}
```

```jsx
// components/services/ServiceCard.jsx
import Link from "next/link";
export default function ServiceCard({ service }) {
  return (
    <Link href={`/services/${service.id}`} className="block rounded border p-4 hover:shadow">
      <h3 className="font-semibold">{service.name}</h3>
      <p className="text-sm text-gray-600">{service.provider}</p>
    </Link>
  );
}
```

```jsx
// components/orders/OrderCard.jsx
import Link from "next/link";
import Badge from "@/components/ui/Badge";

const TONE = { pending: "warning", delivered: "success", cancelled: "neutral" };

export default function OrderCard({ order }) {
  return (
    <Link href={`/orders/${order.id}`} className="block rounded border p-4 hover:shadow">
      <div className="flex justify-between">
        <h3 className="font-semibold">Order #{order.id}</h3>
        <Badge tone={TONE[order.status] ?? "neutral"}>{order.status}</Badge>
      </div>
      <p className="text-sm text-gray-600">KES {order.total}</p>
    </Link>
  );
}
```

```jsx
// components/notifications/NotificationItem.jsx
export default function NotificationItem({ n, onRead }) {
  return (
    <li className={`rounded border p-3 ${n.read ? "opacity-60" : ""}`}>
      <p className="text-sm">{n.message}</p>
      {!n.read && (
        <button onClick={() => onRead(n.id)} className="mt-1 text-xs underline">
          Mark as read
        </button>
      )}
    </li>
  );
}
```

### 6. Navigation components

```jsx
// components/layout/NavLink.jsx — client
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export default function NavLink({ href, children }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
          className={active ? "font-semibold text-black" : "text-gray-600"}>
      {children}
    </Link>
  );
}
```

```jsx
// components/layout/Header.jsx — server
export default function Header({ title }) {
  return (
    <header className="border-b p-4">
      <h1 className="text-lg font-semibold">{title}</h1>
    </header>
  );
}
```

```jsx
// components/layout/Sidebar.jsx — see Ch. 9
```

### 7. Modal & Dropdown (client)

```jsx
"use client";
import { useEffect } from "react";
export default function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={title}
         className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-lg bg-white p-6">
        <div className="flex justify-between">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
```
Mistakes: no focus trap, no Escape handler, no `aria-modal`.

### 8. SearchBar (client, controlled)

```jsx
"use client";
export default function SearchBar({ value, onChange, placeholder = "Search…" }) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label="Search"
      className="w-full rounded border p-2"
    />
  );
}
```
Mistakes: uncontrolled when parent needs the value; missing `aria-label` when no visible label.

### 9. Common Mistakes (all components)
1. `index` as key.
2. Missing `aria-label` on icon-only buttons.
3. UI component importing domain code.
4. Modal without Escape handler or focus management.
5. Controlled input without `onChange`.
6. Badge/Button missing default variant → undefined class.
7. Reusing a component by adding boolean flags — split instead.

### 10. Connections
Ch. 11 layers → Ch. 13 folders → Ch. 15 pages compose these.

### 11. Exercises
1. Build all UI primitives, then use them in `ProductCard`.
2. Build `NotificationItem` with a "mark read" callback.
3. Add `variant="ghost"` to `Button` and use it in the back-link.

### 12. Knowledge Checks
1. Why does `Button` accept `...rest`?
2. Why must `NavLink` be `"use client"`?
3. Difference between `EmptyState` and `Skeleton`?

### 13. Assessment
**A (10).** Deliver `ProductCard`, `ShopCard`, `ServiceCard`, `OrderCard` using shared primitives (`Card`, `Badge`, `Link`). Justify each prop.
**B (5).** Explain why `ProductCard` must not fetch.

---

## Chapter 13: Component Folder Organization

### 1. Objectives
Lay out `components/`, choose named vs default exports, set up absolute imports, avoid circular imports.

### 2. Prerequisites
Ch. 11–12.

### 3. Core Concept
Folders mirror the layer taxonomy. Import paths must be predictable and stable.

```
components/
├─ ui/                Button, Input, Card, Badge, Avatar, Modal, Dropdown, SearchBar, Skeleton, EmptyState
├─ layout/            Header, Sidebar, NavLink, MobileNav
├─ products/          ProductCard, ProductGrid
├─ shops/             ShopCard, ShopGrid
├─ services/          ServiceCard, ServiceGrid
├─ orders/            OrderCard, OrderList
├─ notifications/     NotificationItem
└─ dashboard/         Welcome, RecentOrders, RecommendationRail
lib/
├─ mock/              products.js, shops.js, services.js, orders.js
└─ api/               http.js (Ch. 19)
```

Rules:
- `ui/` never imports from `products/`, `shops/`, `orders/`.
- `products/` may import `ui/`.
- Pages (`app/…`) import from `components/` and `lib/` — nothing else.
- One component per file, filename = component name.

### 4. Why It Exists
- Imports stay short and stable: `@/components/ui/Button` doesn't break when the file moves within `ui/`.
- Layers stay honest — a lint rule or a glance tells you if the taxonomy slipped.

### 5. How It Works

**Named vs default.**
- **Default** export for a file that exports exactly one thing — the standard for components here.
- **Named** exports for utility modules exporting several functions (e.g. `lib/api/http.js`).

**Absolute imports.** Configure once in `jsconfig.json`:

```json
{ "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./*"] } } }
```

Then `import Button from "@/components/ui/Button";`.

**Barrel files** (`index.js` re-exporting the folder) — use sparingly. Barrels can hide circular-import chains; skip unless a folder is large and stable.

**Circular imports** — `ProductCard → ProductGrid → ProductCard`. The fix is structural: put shared code in a lower layer, not a sibling.

### 6. Use / Don't Use
| Barrel | No barrel |
|---|---|
| Stable, large folder (10+ files) | Small folder (2–3 files) |
| Consistent naming | Files you'll rename often |

### 7. Connections
Ch. 11 (layers), Ch. 12 (catalogue), Ch. 14 (pages import).

### 8. Example — imports across layers

```jsx
// app/(customer)/products/page.js (Page)
import ProductGrid from "@/components/products/ProductGrid";
import { MOCK_PRODUCTS } from "@/lib/mock/products";
```

```jsx
// components/products/ProductGrid.jsx (Feature)
import ProductCard from "@/components/products/ProductCard";
import EmptyState from "@/components/ui/EmptyState";
```

```jsx
// components/products/ProductCard.jsx (Shared)
import Badge from "@/components/ui/Badge";
import Link from "next/link";
```

```jsx
// components/ui/Badge.jsx (UI) — imports nothing from components/
```

**Line-by-line:** each layer imports *downward* only. Reading imports top to bottom shows the dependency direction.

### 9. Common Mistakes
1. `ui/Button` importing `products/Product` — layer inversion.
2. Deep barrels causing circular imports.
3. Relative paths everywhere: `../../../../components/ui/Button`.
4. Filename not matching component name.
5. Two components per file.
6. `components/dashboard/` importing `components/orders/` (should go through `lib/` or a shared layer).

### 10. Incorrect vs Corrected

**Layer inversion**
❌ `components/ui/Card.jsx` importing `formatCurrency` from `products/`.
✅ Move `formatCurrency` to `lib/format.js`; both layers import it.

**Relative paths**
❌ `import Button from "../../../components/ui/Button";`
✅ `import Button from "@/components/ui/Button";`

### 11. Diagram
```
app/            (pages — compose only)
  ↓
components/features (products, shops, orders, dashboard)
  ↓
components/shared (ProductCard, ShopCard…)
  ↓
components/ui      (Button, Input, Card, Badge…)
  ↓
lib/               (pure helpers, mock data)
```
Imports flow **downward** only.

### 12. Exercises
1. Configure `jsconfig.json` and rewrite one relative import as absolute.
2. Find a layer inversion in this list and fix: `OrderCard → ProductCard → formatCurrency (in products/)`.
3. Decide: does `ui/` need a barrel file? Justify in one line.

### 13. Knowledge Checks
1. Why must `ui/` not import domain modules?
2. Difference between default and named exports here?
3. What problem do barrel files solve and what do they risk?

### 14. Assessment
**A (10).** Produce the full `components/` tree you will use for PicknPay. For each folder, one line on its responsibility.
**B (5).** Fix a circular import `ProductCard ↔ ProductGrid` with a structural move (not a barrel hack).

### Answer Key
**12.2** Barrels shorten imports in large stable folders; they can hide circular-import chains and increase bundle if over-applied.
**13.2** Extract shared code (`formatCurrency`) into `lib/`; both layers import it. Remove `ProductCard` from `OrderCard`'s path — pass data or use a shared primitive instead.

## Chapter 14: Understanding Pages

### 1. Objectives
Distinguish route/page/layout/component/feature/module. Compose a page from features. Know what `page.js` and `layout.js` each own.

### 2. Prerequisites
Ch. 5–13.

### 3. Core Concept

| Term | Definition | Example |
|---|---|---|
| Route | URL path | `/products/125` |
| Page | The `page.js` file rendering that route | `app/(customer)/products/[id]/page.js` |
| Layout | Persistent wrapper around pages | `app/(customer)/layout.js` |
| Component | Reusable UI function | `ProductCard` |
| Feature | A concept that ties data + several components | `ProductGrid` |
| Module | A file exporting one thing | `lib/format.js` |

A page's job is **composition**: it decides which feature components to render and what data to pass. It should not contain markup beyond structural containers.

### 4. Why It Exists
Pages change when routes change. Features change when business changes. Components change when design changes. Separating them keeps changes local.

### 5. How It Works
- `page.js` gets `params` and `searchParams` from the router.
- It reads data (mock or API) and passes it to features.
- `layout.js` wraps it, and can be *reused* across sibling pages without re-mounting.

### 6. Use / Don't Use
| Compose in page | Put in feature |
|---|---|
| Multiple sections of different kinds | A single section, regardless of size |
| Data-fetching decisions | Pure rendering |

### 7. Connections
Ch. 11 layers, Ch. 15 individual pages, Ch. 16 flows.

### 8. Example — a page that composes

```jsx
// app/(customer)/products/page.js
import ProductGrid from "@/components/products/ProductGrid";
import { MOCK_PRODUCTS } from "@/lib/mock/products";

export default function ProductsPage() {
  // Data: mock. Replace with GET /products in Ch. 19.
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Products</h1>
      <div className="mt-6">
        <ProductGrid products={MOCK_PRODUCTS} />
      </div>
    </main>
  );
}
```

**Line-by-line:**
- Page imports a feature + data. No business markup.
- `<main>` + `<h1>` = structural chrome; feature renders the rest.
- Comment marks the integration seam for Ch. 19.

### 9. Common Mistakes
1. Page containing item markup instead of `<ProductGrid>`.
2. Page doing data shaping that belongs in a feature.
3. Layout containing page-specific content.
4. Putting `"use client"` on a page that only composes.

### 10. Incorrect vs Corrected

**Markup in page**
❌ Page maps `products` directly to `<li>`.
✅ Page renders `<ProductGrid products={products} />`.

**Fetch in shared component**
❌ `ProductCard` fetches.
✅ Page fetches; `ProductCard` renders.

### 11. Diagram
```
app/(customer)/products/page.js   ← page: composes
  ├─ <h1>
  └─ <ProductGrid>                ← feature: maps items
       └─ <ProductCard>           ← shared: renders one
            └─ <Badge>            ← ui
```

### 12. Exercises
1. Identify the layer of 5 files.
2. Rewrite a page that contains `<div>` markup so it composes a feature instead.

### 13. Knowledge Checks
1. Difference between a page and a route?
2. What goes in a page, what goes in a feature?
3. Why not `"use client"` on a composing page?

### 14. Assessment
**A (10).** Write the `ProductsPage`, `ShopsPage`, `ServicesPage` using the same composition pattern, importing `MOCK_*` from `lib/mock/`.

---

## Chapter 15: Building Individual PicknPay Pages

### 1. Objectives
Architect and implement the 16 pages. Each states purpose, route, layout, components, data, interactions, states, responsive behaviour.

### 2. Prerequisites
Ch. 5–14.

### 3. Core Concept
Every page follows the same template. Master the template and 16 pages become 16 fills-in-the-blank.

Template:
```
Purpose · Route · Layout · Components · Data · Interactions · States · Responsive
```

### 4. Why It Exists
Pages that follow one template are individually cheap to reason about and cheap to change. Anomalies stand out.

### 5. How It Works — page-by-page

**1. Homepage (`/`, public, root layout)**
- Components: `Header`, hero, three category cards (Products/Shops/Services), budget CTA, login/register buttons.
- Data: none (static). Interactive: category cards, buttons.
- States: n/a. Responsive: stack on mobile.

```jsx
// app/page.js
import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl font-bold">Karibu PicknPay</h1>
      <p className="mt-2 text-gray-600">Shop local. Discover services. Deliver or pick up.</p>
      <nav className="mt-6 grid gap-3 sm:grid-cols-3">
        <Link href="/products" className="rounded border p-4 text-center">Products</Link>
        <Link href="/shops" className="rounded border p-4 text-center">Shops</Link>
        <Link href="/services" className="rounded border p-4 text-center">Services</Link>
      </nav>
      <div className="mt-6 flex gap-3">
        <Link href="/login" className="rounded bg-black px-4 py-2 text-white">Log in</Link>
        <Link href="/register" className="rounded border px-4 py-2">Register</Link>
      </div>
    </main>
  );
}
```

**2. Login (`/login`, public, redirect if logged in)** — Components: `Input`, `Button`. Data: `POST /login` (hypothetical). States: idle/loading/error. See Ch. 6 §9.2 for the base.

**3. Register (`/register`, public)** — same pattern as Login with more fields (name, email, phone, password, confirm). Client-side validation before submit.

**4. Dashboard (`/dashboard`, authenticated)** — Components: `Welcome`, `SearchBar`, `ProductRail`, `ShopRail`, `ServiceRail`, `RecentOrders`, `NotificationItem` list, `BudgetEntry`. Data: aggregated (mock now, `GET /me/dashboard` later). States: loading (skeleton per rail), empty (EmptyState per rail).

```jsx
// app/(customer)/dashboard/page.js
import Welcome from "@/components/dashboard/Welcome";
import ProductRail from "@/components/dashboard/ProductRail";
import OrderList from "@/components/orders/OrderList";
import { MOCK_PRODUCTS } from "@/lib/mock/products";
import { MOCK_ORDERS } from "@/lib/mock/orders";

export default function DashboardPage() {
  return (
    <main className="flex flex-col gap-8">
      <Welcome name="Customer" />
      <ProductRail title="Recommended for you" products={MOCK_PRODUCTS.slice(0, 6)} />
      <OrderList title="Recent orders" orders={MOCK_ORDERS.slice(0, 3)} />
    </main>
  );
}
```

**5. Products (`/products`)** — components: `SearchBar`, `ProductGrid`. Data: `GET /products` (hypo). Interactions: search, sort (query param `?sort=price`). States: skeleton/empty/error.

**6. Product detail (`/products/[id]`)** — see Ch. 8 §9. Add: shop link, quantity, "Add to cart" (frontend-only for now), "Back to products".

**7. Shops (`/shops`)** — components: `ShopGrid`, `SearchBar`. Same shape as Products, `ShopCard` instead.

**8. Shop detail (`/shops/[id]`)** — profile, area, product rail (`ProductGrid` filtered by shop), contact.

**9. Services (`/services`)** — components: `ServiceGrid`, `SearchBar`. Same shape; `ServiceCard`.

**10. Service detail (`/services/[id]`)** — description, provider, contact button.

**11. Budget discovery (`/budget`)** — the marketplace meaning: input an amount, see products/shops/services *within* that budget. **Not quotations.**

```jsx
// app/(customer)/budget/page.js — client for the input
"use client";
import { useState } from "react";
import ProductGrid from "@/components/products/ProductGrid";
import { MOCK_PRODUCTS } from "@/lib/mock/products";

export default function BudgetPage() {
  const [max, setMax] = useState(1000);
  const matches = MOCK_PRODUCTS.filter((p) => p.price <= max);
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Discover within your budget</h1>
      <label className="flex items-center gap-2">
        <span className="text-sm">Budget (KES)</span>
        <input type="number" min="0" value={max}
               onChange={(e) => setMax(Number(e.target.value))}
               className="w-32 rounded border p-2" />
      </label>
      <ProductGrid products={matches} />
    </main>
  );
}
```

**12. Orders (`/orders`)** — `OrderList` with status filter chips.

**13. Order detail (`/orders/[id]`)** — items, status badge, timeline, delivery/pickup indicator.

**14. Notifications (`/notifications`)** — `NotificationItem` list, "mark all read" (frontend-only now).

**15. Profile (`/profile`)** — `Input`s for name, email, phone, address; `Button` save. Data: `GET /me`, `PATCH /me` (hypo).

**16. Settings (`/settings`)** — notification prefs, language, default delivery/pickup.

### 6. Use / Don't Use
| Page-level state | Feature-level state |
|---|---|
| Cross-section (e.g. budget amount filters whole page) | Local (e.g. active tab inside one card) |

### 7. Connections
Ch. 6 (routes), Ch. 8 (detail params), Ch. 12 (components), Ch. 16 (flows), Ch. 17 (state), Ch. 19 (data).

### 8. Common Mistakes
1. Copy-pasting page markup instead of composing features.
2. Different states handled inconsistently (one page has skeleton, another has spinner).
3. Budget page implementing "quotations" — the correct behaviour is *discovery*.
4. Detail pages not handling `notFound()`.
5. Filter state not reflected in the URL (breaks back button).
6. Profile form mutating `MOCK` data — the mock is read-only; submit is a stub.
7. Treating `/settings` and `/profile` as the same page.

### 9. Incorrect vs Corrected

**Duplicate markup**
❌ `ProductsPage`, `ShopsPage`, `ServicesPage` all hand-write `<ul>` + `<li>`.
✅ Each imports its `*Grid` feature.

**Budget as quotations**
❌ `/budget` has a "Request quote from providers" form.
✅ `/budget` filters products/shops/services by amount.

**No `notFound()`**
❌ `if (!product) return null;`
✅ `notFound()` (Ch. 8).

### 10. Diagram
```
/  ──→ /login ──→ /dashboard ──┬─ /products ──→ /products/[id]
                               ├─ /shops    ──→ /shops/[id]
                               ├─ /services ──→ /services/[id]
                               ├─ /budget   ──→ (matches products/shops/services)
                               ├─ /orders   ──→ /orders/[id]
                               ├─ /notifications
                               ├─ /profile
                               └─ /settings
```

### 11. Exercises
1. Write `ShopsPage` and `ServicesPage` following the Products template exactly.
2. Add a status filter to `/orders` via query params.
3. Add `notFound()` handling to `OrderDetailPage`.

### 12. Knowledge Checks
1. What six things must every page spec declare?
2. Where does budget discovery live, and what does it do?
3. Why does `/settings` differ from `/profile`?

### 13. Assessment
**A (15).** Produce the full spec (purpose, route, layout, components, data, interactions, states, responsive) for **five** pages of your choice from the 16.

---

## Chapter 16: Connecting Pages Together

### 1. Objectives
Model user flows. Ensure every flow is reachable via navigation and every destination is returnable.

### 2. Prerequisites
Ch. 15.

### 3. Core Concept
A **flow** is a sequence of pages a user moves through to accomplish something. Every link in the flow must exist; every page must offer a way back.

### 4. Why It Exists
Pages built in isolation produce dead ends. Flows are the actual user experience.

### 5. How It Works — key flows

**Flow 1 — Onboarding**
```
/  → /login  → /dashboard
```
Post-login redirect: `router.push(next ?? "/dashboard")`. On `/login`, capture `next` from search params.

**Flow 2 — Browsing products**
```
/dashboard → /products → /products/[id] → back to /products
```
Detail page must include the back link (Ch. 8).

**Flow 3 — Budget discovery**
```
/dashboard → /budget → (product/shop/service) → back to /budget
```
Budget page must survive back-nav: keep amount in URL (`/budget?max=1000`) not `useState` alone.

**Flow 4 — Orders**
```
/dashboard → /orders → /orders/[id]
```

**Flow 5 — Deep link**
```
/orders/9 (unauthenticated)  → /login?next=/orders/9  → /orders/9
```

### 6. Use / Don't Use
| URL-carried state | Component state |
|---|---|
| Filters, sort, budget amount | Modal open/closed, hover, temp input |

### 7. Connections
Ch. 9 (navigation primitives), Ch. 17 (state choices), Ch. 19 (data on arrival).

### 8. Example — deep-link safe budget page

```jsx
// app/(customer)/budget/page.js
"use client";
import { useRouter, useSearchParams } from "next/navigation";
import ProductGrid from "@/components/products/ProductGrid";
import { MOCK_PRODUCTS } from "@/lib/mock/products";

export default function BudgetPage() {
  const router = useRouter();
  const params = useSearchParams();
  const max = Number(params.get("max") ?? 1000);

  function setMax(n) {
    router.replace(`/budget?max=${n}`);
  }

  const matches = MOCK_PRODUCTS.filter((p) => p.price <= max);
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Discover within your budget</h1>
      <input type="number" min="0" value={max}
             onChange={(e) => setMax(Number(e.target.value))}
             className="w-32 rounded border p-2" />
      <ProductGrid products={matches} />
    </main>
  );
}
```

**Line-by-line:**
- State lives in the URL → back button and refresh preserve it.
- `router.replace` — doesn't add a history entry per keystroke.
- `params.get("max")` → string, `Number()` converts.

### 9. Common Mistakes
1. Detail pages without back links.
2. Filters kept in `useState` → back button loses them.
3. `router.push` on every keystroke → history spam.
4. Losing `next` after login.
5. Dashboard not linking to `/services` (Ch. 1 warning).
6. Dead-end after `notFound()`.

### 10. Incorrect vs Corrected

**Back nav loses filter**
❌ `useState` for `sort`.
✅ `?sort=price` + `useSearchParams`.

**Lost deep link**
❌ Always redirect to `/dashboard` post-login.
✅ `router.push(next ?? "/dashboard")`.

### 11. Diagram
```
/ → /login → /dashboard
                 ├→ /products → /products/[id] ─back→ /products
                 ├→ /shops    → /shops/[id]
                 ├→ /services → /services/[id]
                 ├→ /budget   → matches → back preserves ?max=
                 └→ /orders   → /orders/[id]
```

### 12. Exercises
1. Add `next` handling to `/login`.
2. Convert `/orders` filter state to query params.
3. Draw the flow for "add to cart → checkout" (proposed; checkout not in scope, but the flow diagram is).

### 13. Knowledge Checks
1. What makes a flow "reachable"?
2. When should state live in the URL?
3. Why is back-link mandatory on detail pages?

### 14. Assessment
**A (10).** Draw and annotate three flows: onboarding, budget discovery, deep-link recovery.

---

## Chapter 17: React State

### 1. Objectives
Use `useState`, update state correctly, control inputs, lift state, derive state, avoid unneeded state.

### 2. Prerequisites
Ch. 10, 16.

### 3. Core Concept
State is **data that changes over time and affects rendering**. Anything else is a variable.

**Mall analogy:** the number of items in a customer's basket — it changes, and the checkout screen must reflect it. The shelf design doesn't change; the basket count does.

### 4. Why It Exists
Without state, React can't know when to re-render. State is the trigger.

### 5. How It Works
- `const [v, setV] = useState(initial)`.
- `setV(newV)` schedules a re-render; do not mutate `v` directly.
- Updates are async — reading `v` immediately after `setV` gives the old value.
- State updates from events; not from render body.
- **Lift state up** when two siblings need it: move to the parent, pass value + callback down.
- **Derive** rather than store: `const total = items.reduce(...)` — don't keep `total` in state.
- **Controlled input**: `value={v} onChange={e => setV(e.target.value)}`.

### 6. Use / Don't Use
| Store in state | Derive |
|---|---|
| User input before submit | Filtered list from another state |
| Toggle (modal open) | Active-link class from pathname |
| Server data after fetch | Sum/total |

| Store in state | Store in URL |
|---|---|
| Ephemeral UI (hover, modal) | Shareable/back-navigable (filters, tabs) |

### 7. Connections
Ch. 16 (URL state), Ch. 18 (props + callbacks), Ch. 22 (performance).

### 8. Example — search input filtering a list

```jsx
"use client";
import { useState } from "react";
import ProductGrid from "@/components/products/ProductGrid";
import { MOCK_PRODUCTS } from "@/lib/mock/products";

export default function ProductsPage() {
  const [q, setQ] = useState("");
  const filtered = MOCK_PRODUCTS.filter((p) =>
    p.name.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <main className="p-6">
      <input value={q} onChange={(e) => setQ(e.target.value)}
             placeholder="Search products" aria-label="Search products"
             className="w-full rounded border p-2" />
      <div className="mt-6"><ProductGrid products={filtered} /></div>
    </main>
  );
}
```

**Line-by-line:**
- `useState("")` — the query.
- `filtered` derived each render — not stored.
- Controlled input: `value` + `onChange` together.

### 9. Common Mistakes
1. Mutating state directly (`items.push(x)` — never).
2. Storing derived data (`total` in state) → drift.
3. Reading state immediately after `setState` → stale.
4. Missing `onChange` in controlled input → read-only.
5. Setting state in render → infinite loop.
6. `"use client"` forgotten → build error.
7. Too many `useState`s that belong in one object.

### 10. Incorrect vs Corrected

**Mutation**
❌ `items.push(newItem); setItems(items);`
✅ `setItems([...items, newItem]);`

**Derived in state**
❌ `const [total, setTotal] = useState(0);` kept in sync manually.
✅ `const total = items.reduce((s, i) => s + i.price, 0);`

**Controlled without onChange**
❌ `<input value={q} />`
✅ `<input value={q} onChange={(e) => setQ(e.target.value)} />`

### 11. Diagram
```
[q] ── onChange ──► setQ
                     ↓
             re-render ProductsPage
                     ↓
             filtered = MOCK.filter(name.includes(q))
                     ↓
             <ProductGrid products={filtered} />
```

### 12. Exercises
1. Add a category filter using two `useState`s (search + category) — derive the visible list.
2. Convert the budget `useState` from Ch. 15 to a URL param (Ch. 16 solution).
3. Add "clear search" button that sets `q = ""`.

### 13. Knowledge Checks
1. What is state?
2. Why can't you read `v` right after `setV(v2)`?
3. When to lift state?
4. When to derive instead of store?

### 14. Assessment
**A (10).** Build a controlled form (name, phone, area) with a derived "is valid" flag (not stored in state).
**B (5).** Explain why mutating an array in state doesn't trigger a re-render.

### Answer Key
**13.2** `setV` schedules an update; the current render's `v` is still the old value.
**15.B** React compares object references; mutating keeps the same reference, so React sees no change.

---

## Chapter 18: Data Flow

### 1. Objectives
Pass data parent→child via props, communicate child→parent via callbacks, own state at the right level, handle loading/errors, distinguish mock from API.

### 2. Prerequisites
Ch. 17.

### 3. Core Concept
Data flows **down** as props; events flow **up** as callbacks.

**Mall analogy:** a manager hands each seller a list of today's prices (props down). The seller reports a completed sale back to the manager (callback up). The manager owns the total; the seller doesn't.

### 4. Why It Exists
Single source of truth. If two components could both change the same data, they'd drift.

### 5. How It Works
- Parent fetches (or receives) data → passes to children as props.
- Child fires `onX(value)` when the user acts; parent updates state.
- State lives at the **lowest common ancestor** of every component that needs it.
- Loading/error: parent tracks `status: 'idle' | 'loading' | 'ready' | 'error'`; children render per status.

### 6. Use / Don't Use
| Callback up | Context / store |
|---|---|
| 1–2 levels deep | Very deep trees, many branches (out of scope here) |

### 7. Connections
Ch. 17 (state), Ch. 19 (API), Ch. 22 (rendering perf).

### 8. Example — parent owns list + search, child reports interaction

```jsx
// app/(customer)/products/page.js — parent owns state
"use client";
import { useState } from "react";
import SearchBar from "@/components/ui/SearchBar";
import ProductGrid from "@/components/products/ProductGrid";
import { MOCK_PRODUCTS } from "@/lib/mock/products";

export default function ProductsPage() {
  const [q, setQ] = useState("");
  const filtered = MOCK_PRODUCTS.filter((p) =>
    p.name.toLowerCase().includes(q.toLowerCase())
  );
  return (
    <main className="p-6">
      <SearchBar value={q} onChange={setQ} />
      <div className="mt-6"><ProductGrid products={filtered} /></div>
    </main>
  );
}
```

```jsx
// components/ui/SearchBar.jsx — child reports via onChange
"use client";
export default function SearchBar({ value, onChange, placeholder = "Search…" }) {
  return (
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)}
           placeholder={placeholder} aria-label="Search"
           className="w-full rounded border p-2" />
  );
}
```

**Line-by-line:**
- Parent holds `q` — single source of truth.
- Child is **controlled**: receives `value`, emits `onChange`. No local state.
- `ProductGrid` receives the already-filtered list — no filtering logic duplicated.

### 9. Common Mistakes
1. Child keeping its own copy of parent state → drift.
2. Uncontrolled `SearchBar` while parent expects the value.
3. Prop-drilling 5 levels deep — refactor or use a shared parent.
4. Passing `setState` directly as `onChange` with no shaping (okay here, dangerous with multiple args).
5. Forgetting `"use client"` on any component that uses state.
6. Loading state missing on fetch → content flashes empty.

### 10. Incorrect vs Corrected

**Drift**
❌ Parent has `q`; `SearchBar` has its own `useState("")`.
✅ One owner; child controlled.

**No loading state**
❌ `if (!data) return null;`
✅ `if (status === "loading") return <Skeleton className="h-24" />;`

**Prop drilling**
❌ `A → B → C → D → Leaf(product)` where only `Leaf` needs it.
✅ Pass through `A` only if intermediate components are pure; otherwise lift differently.

### 11. Diagram
```
ProductsPage (owns q)
   │ value=q        ↑ onChange
   ▼                │
 SearchBar ──► user types ──► onChange(q)
   │
ProductsPage re-renders
   │ filtered (derived)
   ▼
 ProductGrid ──► ProductCard (product)
```

### 12. Exercises
1. Add an `onClear` button in `SearchBar` that calls `onChange("")`.
2. Add a `loading` boolean to `ProductsPage` and render `<Skeleton>` while true.
3. Move the `q` filter to the URL (`?q=`) and explain the trade-off.

### 13. Knowledge Checks
1. Which direction does data flow? Which does events?
2. What does "single source of truth" mean here?
3. Where should state live?
4. Why is a child that copies parent state a bug?

### 14. Assessment
**A (10).** Build `NotificationList` where the parent owns `notifications`, children report "mark read" via `onRead(id)`; show the state shape and the callback signature.
**B (5).** Explain the difference between storing a filtered list and deriving it.

### Answer Key
**13.2** One owner of each piece of state; all others read or report, never duplicate.
**15.B** Storing risks drift when the source changes; deriving is always consistent.

## Chapter 23: Building the PicknPay Customer Dashboard

### 1. Objectives
Build the dashboard incrementally in 14 stages. Each stage: objective, concepts, files, why, example, exercise, expected behaviour, test, mistakes, checkpoint.

### 2. Prerequisites
Chapters 1–22. You should have a Next.js App Router project at `D:\picknpay\picknpay-web` and Tailwind configured.

### 3. Core Concept
The dashboard is the composite of Ch. 3 sections wired through Ch. 5–22 patterns. Build in *stages*; each stage ends in something visible and testable.

---

### Stage 1 — Understand requirements
**Objective.** Write down the six things the dashboard must do: greet, search, surface recommendations (products/shops/services), show recent orders, show notifications, link to budget discovery.
**Files.** None.
**Exercise.** Write a half-page requirements note.

### Stage 2 — Plan layout
**Objective.** Decide section order and responsive behaviour.
**Files.** None.
**Example layout:** mobile stack → tablet 2-col → desktop 3-col.
**Exercise.** Sketch mobile / tablet / desktop on paper.

### Stage 3 — Design route structure
**Objective.** Confirm `app/(customer)/dashboard/page.js` exists and is guarded by `(customer)/layout.js`.
**Files.** `app/(customer)/layout.js`, `app/(customer)/dashboard/page.js`.
**Checkpoint.** Visiting `/dashboard` unauthenticated redirects to `/login`.

### Stage 4 — Create dashboard route
**Objective.** Add the route and a placeholder page.
**Files.** `app/(customer)/dashboard/page.js`.

```jsx
export default function DashboardPage() {
  return <main className="p-6"><h1 className="text-2xl font-bold">Dashboard</h1></main>;
}
```

### Stage 5 — Create dashboard layout
**Objective.** Add the persistent shell (sidebar + header).
**Files.** `app/(customer)/layout.js` (see Ch. 7 §9).
**Checkpoint.** Sidebar visible on every customer route; does **not** re-mount when navigating.

### Stage 6 — Build navigation
**Objective.** Use `NavLink` (Ch. 12) with active state.
**Files.** `components/layout/NavLink.jsx`, `components/layout/Sidebar.jsx`.
**Checkpoint.** `/orders/9` highlights "Orders".

### Stage 7 — Build UI primitives
**Objective.** `Button`, `Card`, `Badge`, `Skeleton`, `EmptyState`.
**Files.** `components/ui/*`.
**Checkpoint.** Each used at least once on the dashboard.

### Stage 8 — Build feature sections
**Objective.** `Welcome`, `ProductRail`, `ShopRail`, `ServiceRail` (each = title + grid).
**Files.** `components/dashboard/Welcome.jsx`, `ProductRail.jsx`, `ShopRail.jsx`, `ServiceRail.jsx`.

```jsx
// components/dashboard/ProductRail.jsx
import ProductCard from "@/components/products/ProductCard";
import EmptyState from "@/components/ui/EmptyState";

export default function ProductRail({ title, products }) {
  if (!products?.length) return <EmptyState label={`No ${title.toLowerCase()}`} />;
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.slice(0, 6).map((p) => (
          <li key={p.id}><ProductCard product={p} /></li>
        ))}
      </ul>
    </section>
  );
}
```

**Line-by-line:** `title` prop → heading; guard empty → `EmptyState`; `slice(0, 6)` caps the rail; key = `p.id`.

**Checkpoint.** Rails render with mock data.

### Stage 9 — Orders + notifications
**Objective.** `OrderList` (Ch. 15), `NotificationItem` list.
**Files.** `components/orders/OrderList.jsx`, dashboard uses both.

### Stage 10 — Responsive
**Objective.** Confirm Ch. 20 patterns: 1 → 2 → 3 columns; sidebar collapses or scrolls horizontally on mobile.
**Checkpoint.** Test at 375px, 768px, 1440px.

### Stage 11 — State and interactions
**Objective.** Search filters rails; budget CTA navigates to `/budget?max=`.
**Files.** Extract interactive parts to a client component (`SearchWrapper` pattern, Ch. 22).

### Stage 12 — Backend prep
**Objective.** Each rail accepts `products`/`shops`/`services` props. In `dashboard/page.js`, replace mock imports with `await api(...)` only after endpoint verified (Ch. 19).
**Files.** `lib/api/http.js`; comment with verification date.

### Stage 13 — Test navigation
**Objective.** Every link works, back button works, deep link preserves destination.
**Checkpoint.**
- `/dashboard` → `/products` → back.
- `/orders/9` → back → `/orders`.
- `/orders/9` (unauth) → `/login?next=/orders/9` → `/orders/9`.

### Stage 14 — Review
**Objective.** Code-quality pass.
**Checklist:**
- No `"use client"` above the smallest interactive boundary.
- No `key={index}`.
- No `<a href>` for internal nav.
- Every interactive element has a focus ring.
- Every icon button has `aria-label`.
- No unfetched endpoint assumed to exist.
- No raw hex colours outside the theme.

### 4. Common Mistakes (aggregate)
1. Building all sections in one file (`dashboard/page.js` becomes 300 lines).
2. Skipping stages 11–12 and wiring APIs blind.
3. Forgetting mobile test until end.
4. Putting `"use client"` on `dashboard/page.js` unnecessarily.
5. Treating `Skeleton` as an afterthought.

### 5. Assessment
**A (10).** Deliver a working dashboard at `/dashboard` that renders: Welcome, SearchBar, ProductRail, ShopRail, ServiceRail, OrderList, Notification list. All use mock data; all rails handle empty state.
**B (5).** Justify placement of `"use client"`.
**C (5).** Demonstrate Stage 13 checkpoints.

---

## Chapter 24: Full Application Architecture

### 1. Objectives
See the whole system: folder tree, route→page map, page→component map, dependency/navigation/data-flow diagrams, URL → rendered page walkthrough.

### 2. Prerequisites
Chapters 1–23.

### 3. Folder Tree (proposed, verify against project)

```
picknpay-web/
├─ app/
│  ├─ layout.js
│  ├─ page.js                                   → /
│  ├─ globals.css
│  ├─ not-found.js
│  ├─ login/page.js                             → /login
│  ├─ register/page.js                          → /register
│  └─ (customer)/
│     ├─ layout.js                              (guard + shell)
│     ├─ dashboard/page.js                      → /dashboard
│     ├─ products/page.js                       → /products
│     ├─ products/[id]/page.js                  → /products/[id]
│     ├─ shops/page.js                          → /shops
│     ├─ shops/[id]/page.js                     → /shops/[id]
│     ├─ services/page.js                       → /services
│     ├─ services/[id]/page.js                  → /services/[id]
│     ├─ budget/page.js                         → /budget
│     ├─ orders/page.js                         → /orders
│     ├─ orders/[id]/page.js                    → /orders/[id]
│     ├─ notifications/page.js                  → /notifications
│     ├─ profile/page.js                        → /profile
│     └─ settings/page.js                       → /settings
├─ components/
│  ├─ ui/            Button, Input, Card, Badge, Avatar, Modal, Dropdown,
│  │                 SearchBar, Skeleton, EmptyState
│  ├─ layout/        Header, Sidebar, NavLink, MobileNav
│  ├─ dashboard/     Welcome, ProductRail, ShopRail, ServiceRail
│  ├─ products/      ProductCard, ProductGrid
│  ├─ shops/         ShopCard, ShopGrid
│  ├─ services/      ServiceCard, ServiceGrid
│  ├─ orders/        OrderCard, OrderList
│  └─ notifications/ NotificationItem
├─ lib/
│  ├─ api/http.js
│  ├─ mock/products.js · shops.js · services.js · orders.js · notifications.js
│  └─ format.js
├─ public/
├─ jsconfig.json
├─ next.config.js
├─ tailwind.config.js
└─ package.json
```

### 4. Route → Page map
See Ch. 6 §8. Sixteen routes; three public, thirteen authenticated; no role-restricted routes in this app.

### 5. Page → Component map (excerpt)

| Page | Uses |
|---|---|
| `/` | (static markup, no shared components required) |
| `/login` | `Input`, `Button` |
| `/register` | `Input`, `Button` |
| `/dashboard` | `Welcome`, `ProductRail`, `ShopRail`, `ServiceRail`, `OrderList`, `NotificationItem`, `SearchBar` |
| `/products` | `SearchBar`, `ProductGrid` → `ProductCard` → `Badge` |
| `/products/[id]` | back `Link`, `Button`, `Badge` |
| `/shops` | `SearchBar`, `ShopGrid` → `ShopCard` |
| `/shops/[id]` | `ProductGrid` (filtered), `Button` |
| `/services` | `SearchBar`, `ServiceGrid` → `ServiceCard` |
| `/services/[id]` | `Button` |
| `/budget` | `SearchBar`, `ProductGrid`/`ShopGrid`/`ServiceGrid` |
| `/orders` | `OrderList` → `OrderCard` → `Badge` |
| `/orders/[id]` | `Badge`, back `Link` |
| `/notifications` | `NotificationItem` |
| `/profile` | `Input`, `Button` |
| `/settings` | `Input`, `Button` |

### 6. Component dependency (downward only)
```
Pages ─► Features ─► Shared (ProductCard, ShopCard, OrderCard)
                       │
                       ▼
                       UI (Button, Card, Badge, Input, SearchBar, Skeleton, EmptyState)
                       │
                       ▼
                       lib (format, api, mock)
```

### 7. Navigation diagram
```
/ (public) ──login──► /dashboard
            ──register► /dashboard (after create)
                         │
     ┌───────────────────┼───────────────────┬────────────┐
     ▼                   ▼                   ▼            ▼
  /products           /shops              /services    /budget
     │                   │                   │            │
     ▼                   ▼                   ▼            ▼
  /products/[id]      /shops/[id]         /services/[id]  (matches)
     │                   │                   │
     └───── back ────────┴────── back ───────┘

  /dashboard ──► /orders ──► /orders/[id]
  /dashboard ──► /notifications
  /dashboard ──► /profile
  /dashboard ──► /settings
```

### 8. Data-flow diagram
```
Browser URL /products
        │
        ▼
app/(customer)/layout.js ─ guard (server) → redirect if unauth
        │
        ▼
app/(customer)/products/page.js ─ server fetch (or mock)
        │ products
        ▼
components/products/ProductGrid ─ client boundary if state needed
        │
        ▼
components/products/ProductCard ─ ProductCard(product)
        │
        ▼
components/ui/Badge (tone)
```

### 9. Frontend ↔ backend communication
```
Next.js (localhost:3000)                 Laravel (127.0.0.1:8000)
────────────────────                     ──────────────────────
lib/api/http.js ── fetch ──────────────► routes/api.php  (verify!)
                                          │
                                          ▼
                                       Controller
                                          │
                                          ▼
                                       PostgreSQL
                                          │
                                          ◄──── JSON
ProductGrid(products) ◄─────────────────
```

Authenticated requests carry `Authorization: Bearer <token>` (Sanctum — mechanism depends on setup: cookie vs token — verify).

### 10. URL → rendered page walkthrough — `/products/125`

1. Browser requests `/products/125`.
2. Next.js matches `app/(customer)/products/[id]/page.js`, `params = { id: "125" }`.
3. Root layout `app/layout.js` renders `<html><body>`.
4. `(customer)/layout.js` runs its guard; if unauth, `redirect("/login?next=/products/125")`.
5. `page.js` converts `params.id` → `125`, calls `api("/products/125")` (hypothetical) or reads mock.
6. `notFound()` if missing.
7. Page renders back link + `ProductCard`/detail markup.
8. Layout persists (sidebar stays); only `children` changes on subsequent navigation.

### 11. Common Mistakes
1. Cross-layer imports (UI → domain).
2. `"use client"` at the top of `app/layout.js`.
3. Assuming endpoints or Sanctum mechanism.
4. Feature components doing their own fetches (breaks Server Component model).
5. Deep prop drilling instead of composing at the page.
6. Forgetting back links on detail pages.
7. Filters in `useState` instead of URL params.

### 12. Assessment
**A (15).** Produce, for your own project, an up-to-date version of §3 (folder tree), §4 (route map), §5 (page→component map). Mark any row where the actual project differs from this book — those differences are your real work.
**B (5).** Trace `/orders/9` through the walkthrough of §10 in your own words.

### Answer Key
**12.B** Expected: match `app/(customer)/orders/[id]/page.js`; root + customer layouts wrap; guard runs; `params.id="9"`; `Number()`; fetch or mock; `notFound()` on miss; render; layout persists across back-nav.

---

# Part 9 — Assessments and Reference

## A. Chapter-by-chapter recap

| Ch. | Core skill |
|---|---|
| 1 | Dashboard as hub, not landing or profile |
| 2 | UI/UX, states, responsive |
| 3 | Section inventory, mock vs real |
| 4 | Stage-by-stage build |
| 5 | Folder → URL; `page.js`/`layout.js`/`[id]`; string params |
| 6 | Route plan; zones; placement ≠ protection |
| 7 | Route groups; nested layouts; guard in layout |
| 8 | `params`, `notFound()`, back links |
| 9 | `Link`/`useRouter`/`usePathname`/`useSearchParams` |
| 10 | Components, props, children, keys |
| 11 | Layers: page/feature/shared/ui |
| 12 | Component catalogue |
| 13 | Folders, absolute imports, no circular |
| 14 | Page = composition |
| 15 | 16 pages, one template |
| 16 | Flows; URL state |
| 17 | `useState`, derive vs store |
| 18 | Props down, callbacks up, single owner |
| 19 | `lib/api/http`, no assumed endpoints |
| 20 | Tailwind tokens, breakpoints |
| 21 | a11y: semantics, labels, focus, dialog |
| 22 | Server vs client, `next/image`, lazy |
| 23 | 14-stage build |
| 24 | Whole-system view |

## B. Final practical assessment

**Build the complete customer dashboard end-to-end.**

Deliverable: a working `/dashboard` in the student's own project.

Requirements:
1. Route exists at `app/(customer)/dashboard/page.js` and is guarded by `(customer)/layout.js`.
2. Layouts: root + customer shell; layout persists across navigation.
3. Sections: Welcome, SearchBar, ProductRail, ShopRail, ServiceRail, OrderList, Notification list, Budget CTA.
4. Rails show a `Skeleton` while loading and an `EmptyState` when empty.
5. Detail links work and back links exist on detail pages.
6. One client-boundary component wraps the search; the rest is server.
7. Tailwind theme token for brand colour; all interactive elements have `focus:ring-2`.
8. Icon-only buttons have `aria-label`.
9. All data is either clearly-marked mock OR a verified endpoint (with dated comment in `lib/api/http.js`).
10. Mobile tested at 375px; tablet at 768px; desktop at 1440px.

Marking rubric (100):
- Routing & guards: 20
- Layouts & composition: 15
- Component layering (page/feature/shared/ui): 15
- State & data flow: 15
- a11y: 10
- Tailwind & responsive: 10
- Server/client boundary choices: 10
- Test evidence (screenshots / walkthrough): 5

## C. Debugging exercises (with answers)

1. `/products` shows a 404. Folder has `index.js`. **Fix:** rename to `page.js`.
2. `/orders/9` shows "Order undefined". **Cause:** `params.id` treated as number or missing. **Fix:** `const id = Number(params.id); if (!Number.isFinite(id)) notFound();`.
3. Clicking a sidebar link reloads the whole page. **Cause:** `<a href>`. **Fix:** `<Link>`.
4. `usePathname()` errors at build. **Cause:** no `"use client"`. **Fix:** add to top of file.
5. `params.id === 125` is never true. **Cause:** `"125" === 125` is false. **Fix:** `Number(params.id)`.
6. Dashboard sidebar re-mounts every navigation. **Cause:** `key` on layout or `"use client"` at root. **Fix:** remove the key; move `"use client"` to leaf.
7. Empty state flashes before data loads. **Cause:** no `loading` state. **Fix:** `Skeleton` while `status === "loading"`.
8. Back button loses filter. **Cause:** state in `useState`. **Fix:** URL param + `useSearchParams`.
9. `ProductCard` triggers a fetch on mount. **Cause:** layer inversion. **Fix:** pass `product` as prop.
10. Authenticated fetch returns 401. **Cause:** missing token header or expired session. **Fix:** check `lib/api/http.js` auth header; verify Sanctum mechanism.

## D. Glossary

- **API** — Application Programming Interface; here the Laravel JSON endpoints.
- **App Router** — Next.js routing system using `app/` and `page.js`/`layout.js`.
- **Authenticated route** — Route only logged-in customers may access.
- **Barrel file** — `index.js` re-exporting a folder (use sparingly).
- **Client Component** — Component with `"use client"` that hydrates in the browser.
- **Controlled input** — Input with `value` + `onChange` tied to state.
- **Dynamic route** — Folder like `[id]` whose value comes from the URL.
- **Guard** — A check that redirects or blocks a request (usually in a layout or middleware).
- **Layout** — Persistent shell wrapping pages (`layout.js`).
- **Lifting state** — Moving state to a common ancestor so siblings share it.
- **Middleware** — Server-side code that runs per request before routing.
- **Mock data** — Local placeholder data used before API integration.
- **`notFound()`** — Next.js helper that renders the nearest `not-found.js` with 404.
- **Page** — The `page.js` file rendering a route.
- **`params`** — Router prop carrying dynamic segments (`params.id`).
- **Props** — Read-only inputs passed from parent to child.
- **Route** — URL path that maps to a page.
- **Route group** — `(name)` folder that organises files but does not change the URL.
- **Sanctum** — Laravel's token/auth package; mechanism depends on setup — verify.
- **Server Component** — Default App Router component; renders on the server.
- **State** — Data that changes over time and affects rendering.
- **`useRouter`** — Programmatic navigation hook.
- **`usePathname`** — Hook returning the current URL path.
- **`useSearchParams`** — Hook returning query parameters.
- **`useState`** — State primitive hook.
- **SSR / CSR** — Server-side rendering / Client-side rendering.

## E. References

- Next.js — https://nextjs.org/docs
- React — https://react.dev
- Tailwind CSS — https://tailwindcss.com/docs
- MDN Web Docs — https://developer.mozilla.org
- Laravel Sanctum — https://laravel.com/docs/sanctum (verify the version against `picknpay-api`)
- WCAG quick reference — https://www.w3.org/WAI/WCAG21/quickref/

---

# Closing note

This textbook teaches patterns, not your codebase. Every path, endpoint, and component is a **proposal**. Before wiring anything into `D:\picknpay\picknpay-web`, verify it against:

- `picknpay-web/app/` — what routes exist.
- `picknpay-web/components/` — what already exists to reuse.
- `picknpay-api/routes/api.php` — which endpoints are real and their shape.
- Your Sanctum setup — how tokens and sessions actually work.

Where this book and your project disagree, your project wins. Update the book's maps to match reality, then continue building.

*End of book.*