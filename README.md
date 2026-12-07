# Ecommerce

An e-commerce application with an ASP.NET Core API and a React storefront/admin UI. The API owns application data and business logic; the frontend communicates with it over HTTP.

Repository: [pa3cknavarro/Ecommerce](https://github.com/pa3cknavarro/Ecommerce)

## Repository layout

| Path | Purpose |
|---|---|
| `Ecommerce.Api` | ASP.NET Core API, PostgreSQL persistence, and API documentation |
| `Ecommerce.Main` | React and TypeScript storefront/admin UI |
| `Ecommerce.sln` | Visual Studio solution containing both projects |

## Storefront and admin UI

The Store hero rotates through distinct product images returned by the existing product API and is 25% shorter than its former responsive height. Admin Customers and Products listings show Customer Class and Category names while retaining their IDs for CRUD operations. See [`UI_IMPROVEMENTS_REPORT.md`](UI_IMPROVEMENTS_REPORT.md) for implementation and verification details.

## Prerequisites

- .NET 11 SDK
- Node.js and npm
- PostgreSQL

## Run locally

Configure the API connection string in PowerShell, replacing the example values with your local PostgreSQL settings:

```powershell
$env:ConnectionStrings__EcommerceDb = "Host=localhost;Port=5432;Database=ecommerce;Username=postgres;Password=your_password"
```

Start the API from the repository root:

```powershell
dotnet run --project Ecommerce.Api
```

In another terminal, start the frontend:

```powershell
Set-Location Ecommerce.Main
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The API launch profile serves Swagger at `https://localhost:53330/swagger`.

## Build and checks

Build the .NET solution:

```powershell
dotnet build Ecommerce.sln
```

Run frontend checks from `Ecommerce.Main`:

```powershell
Set-Location Ecommerce.Main
npm run lint
npm test
npm run build
```

## Documentation

- [`Ecommerce.Api/ARCHITECTURE.md`](Ecommerce.Api/ARCHITECTURE.md) — API architecture
- [`Ecommerce.Api/HOW_IT_WORKS.md`](Ecommerce.Api/HOW_IT_WORKS.md) — API request flow and data store
- [`Ecommerce.Main/API_INTEGRATION.md`](Ecommerce.Main/API_INTEGRATION.md) — frontend/API integration status
- [`Ecommerce.Main/HOW_IT_WORKS.md`](Ecommerce.Main/HOW_IT_WORKS.md) — frontend behavior and architecture
