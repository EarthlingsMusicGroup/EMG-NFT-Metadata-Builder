/** Lets the budget check import extensionless TypeScript the same way Next does. */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") && !specifier.includes(".ts") && !specifier.includes(".js")) {
    return nextResolve(`${specifier}.ts`, context);
  }
  return nextResolve(specifier, context);
}
