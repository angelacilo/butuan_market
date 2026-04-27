// Stub for Supabase client to prevent compile errors during migration
const createStubProxy = (path: string = ''): any => {
  return new Proxy(() => {}, {
    get: (target, prop) => {
      const nextPath = path ? `${path}.${String(prop)}` : String(prop);
      
      // Special case for methods that should return specific shapes
      if (prop === 'from') {
        return () => createStubProxy(nextPath);
      }
      if (prop === 'auth') {
        return createStubProxy(nextPath);
      }
      if (prop === 'select' || prop === 'eq' || prop === 'single' || prop === 'maybeSingle' || prop === 'order' || prop === 'limit' || prop === 'insert' || prop === 'update' || prop === 'delete' || prop === 'channel' || prop === 'on' || prop === 'subscribe') {
        return () => createStubProxy(nextPath);
      }

      // Default mock returns
      if (prop === 'getUser') return () => Promise.resolve({ data: { user: null }, error: null });
      if (prop === 'getSession') return () => Promise.resolve({ data: { session: null }, error: null });
      if (prop === 'signOut') return () => Promise.resolve({ error: null });

      return createStubProxy(nextPath);
    },
    apply: (target, thisArg, args) => {
      console.warn(`Supabase stub called at "${path}" with args:`, args);
      return createStubProxy(path);
    }
  });
};

export const createClient = () => {
  return createStubProxy();
};
