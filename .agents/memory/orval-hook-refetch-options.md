---
name: Orval hook polling options
description: How to correctly pass react-query options (like refetchInterval) to Orval-generated no-arg query hooks without TS errors.
---

Generated hooks like `useGetFoo({ query: { refetchInterval: 60000 } })` fail to typecheck with `Property 'queryKey' is missing` — the generated `options.query` type is the full `UseQueryOptions`, which requires `queryKey`.

**Why:** the generated `getGetFooQueryOptions` merges `queryOptions?.queryKey ?? getGetFooQueryKey()` at runtime, but the TS signature still types `query` as the full options object with a required `queryKey`.

**How to apply:** import the matching `getGetFooQueryKey` helper alongside the hook and pass it explicitly:

```ts
import { useGetFoo, getGetFooQueryKey } from "@workspace/api-client-react";

useGetFoo({ query: { refetchInterval: 60000, queryKey: getGetFooQueryKey() } });
```

This matches the existing documented pattern for `enabled` in the react-vite frontend rules — the same fix applies to any query option, not just `enabled`.
