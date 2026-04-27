// Stub for Supabase server to prevent compile errors during migration
const createStubProxy = (path: string = ''): any => {
  return new Proxy(() => {}, {
    get: (target, prop) => {
      const nextPath = path ? `${path}.${String(prop)}` : String(prop);
      
      if (prop === 'from') {
        return () => createStubProxy(nextPath);
      }
      if (prop === 'auth') {
        return createStubProxy(nextPath);
      }
      if (prop === 'select' || prop === 'eq' || prop === 'single' || prop === 'maybeSingle' || prop === 'order' || prop === 'limit' || prop === 'insert' || prop === 'update' || prop === 'delete' || prop === 'in') {
        return () => createStubProxy(nextPath);
      }

      if (prop === 'getUser') return () => Promise.resolve({ data: { user: null }, error: null });

      return createStubProxy(nextPath);
    },
    apply: (target, thisArg, args) => {
      console.warn(`Supabase server stub called at "${path}" with args:`, args);
      return Promise.resolve(createStubProxy(path));
    }
  });
};

export const createClient = async () => {
  return createStubProxy();
};
