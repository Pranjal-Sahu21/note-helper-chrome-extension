# Storage Architecture & Abstraction — PageGist

## Storage Evolution Phases

### Phase 1: Local Storage (`chrome.storage.local`)

- Zero external backend dependency required.
- Fast, asynchronous local persistence directly in browser storage.
- Encapsulated within specialized stores: `annotationStore` and `noteStore`.

### Phase 2: Dual Storage / Cloud Synchronization (Future)

- When backend synchronization is enabled, store modules perform optimistic local updates in `chrome.storage.local` while queuing sync tasks to the REST backend.
- Fallback mechanisms preserve user edits offline when connection to backend is interrupted.

---

## Clean Store Interface Pattern

Extension components **never** directly invoke `chrome.storage.local.get` or `chrome.storage.local.set`. Instead, they interact via abstract interfaces:

```ts
// Annotation Store Interface
export interface IAnnotationStore {
  getAll(): Promise<Annotation[]>;
  getByUrl(url: string): Promise<Annotation[]>;
  getById(id: string): Promise<Annotation | null>;
  create(
    annotation: Omit<Annotation, "id" | "createdAt" | "updatedAt">,
  ): Promise<Annotation>;
  update(id: string, updates: Partial<Annotation>): Promise<Annotation | null>;
  delete(id: string): Promise<boolean>;
  clear(): Promise<void>;
}
```

This ensures UI components remain agnostic to whether storage is backed by browser local storage or PostgreSQL API endpoints.
