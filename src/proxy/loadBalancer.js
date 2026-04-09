export async function getNextTarget(pathPrefix) {
  const { services } = (await import("../config/index.js")).default;
  return services[pathPrefix].targets[0]; // always first target for now
}
