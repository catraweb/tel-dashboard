/**
 * Hash-based Router — Simple client-side routing
 */

let routes = {};
let currentRoute = null;
let routeParams = {};
let listeners = [];

const ROUTE_CHANGE_EVENT = 'p2tl:route-change';

/**
 * Initialize router with route definitions
 * @param {Object} routeDefs - { '/path': { module: 'moduleId', roles: [] } }
 */
export function initRouter(routeDefs) {
  routes = routeDefs;
  window.addEventListener('hashchange', handleHashChange);
  // Don't call handleHashChange() here - let the natural hashchange event fire
  // Initial navigation is triggered by app.js setting window.location.hash
}

/**
 * Navigate to a route
 * @param {string} hash - Hash path (e.g., '#/p2tl?date=2025-01-15')
 */
export function navigate(hash) {
  if (!hash.startsWith('#')) hash = '#' + hash;
  window.location.hash = hash;
}

/**
 * Dispatch the current hash route immediately (if any).
 * Used after router init to process the initial URL route
 * (e.g., page opened with #/p2tl) so guards run for it too.
 */
export function dispatch() {
  if (!window.location.hash) return;
  handleHashChange();
}

/**
 * Get current route params
 * @returns {Object}
 */
export function getParams() {
  return { ...routeParams };
}

/**
 * Get current route info
 * @returns {Object|null}
 */
export function getCurrentRoute() {
  return currentRoute;
}

/**
 * Subscribe to route changes
 * @param {Function} callback 
 * @returns {Function} unsubscribe
 */
export function onRouteChange(callback) {
  listeners.push(callback);
  return () => {
    const idx = listeners.indexOf(callback);
    if (idx > -1) listeners.splice(idx, 1);
  };
}

/**
 * Handle hash change event
 * @private
 */
function handleHashChange() {
  const hash = window.location.hash.slice(1); // Remove #
  const [path, queryString] = hash.split('?');
  
  // Parse query params
  routeParams = {};
  if (queryString) {
    const params = new URLSearchParams(queryString);
    for (const [key, value] of params) {
      if (routeParams[key] !== undefined) {
        if (!Array.isArray(routeParams[key])) routeParams[key] = [routeParams[key]];
        routeParams[key].push(value);
      } else {
        routeParams[key] = value;
      }
    }
  }
  
  // Find matching route
  const matchedRoute = findRoute(path);
  currentRoute = matchedRoute ? { ...matchedRoute, path, params: routeParams } : null;
  
  // Notify listeners
  listeners.forEach(cb => {
    try { cb(currentRoute, routeParams); } catch (e) { console.error('Route listener error:', e); }
  });
  
  window.dispatchEvent(new CustomEvent(ROUTE_CHANGE_EVENT, { detail: { route: currentRoute, params: routeParams } }));
}

/**
 * Find matching route definition
 * @private
 */
function findRoute(path) {
  // Treat empty path as root
  if (!path || path === '') path = '/';
  
  // Exact match first
  if (routes[path]) return routes[path];
  
  // Pattern match (e.g., /module/:param)
  for (const [pattern, def] of Object.entries(routes)) {
    const regex = patternToRegex(pattern);
    const match = path.match(regex);
    if (match) {
      // Extract params from path
      const paramNames = (pattern.match(/:(\w+)/g) || []).map(p => p.slice(1));
      paramNames.forEach((name, i) => {
        routeParams[name] = match[i + 1];
      });
      return def;
    }
  }
  
  return null;
}

/**
 * Convert route pattern to regex
 * @private
 */
function patternToRegex(pattern) {
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:(\w+)/g, '([^/]+)');
  return new RegExp(`^${escaped}$`);
}

/**
 * Build URL with params
 * @param {string} path 
 * @param {Object} params 
 * @returns {string}
 */
export function buildUrl(path, params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (Array.isArray(value)) {
        value.forEach(v => search.append(key, v));
      } else {
        search.set(key, value);
      }
    }
  });
  const query = search.toString();
  return `#${path}${query ? '?' + query : ''}`;
}

export { ROUTE_CHANGE_EVENT };