# STANDARDS.md

## Please follow these Coding guidelines

1. **Keep It Simple**  
   Write clean, readable, and maintainable code. Avoid unnecessary complexity and overengineering.

2. **Follow Existing Patterns**  
   Respect the project's existing architecture, conventions, naming, and folder structure. Do not introduce new patterns without a good reason.

3. **Single Responsibility**  
   Each function, class, and module should have one clear responsibility. Keep functions small and focused.

4. **Avoid Duplication**  
   Reuse existing utilities and components. Do not duplicate logic or reinvent functionality already available in the project.

5. **Type Safety**  
   Use proper types and avoid `any` or unsafe type casting. Handle nullable and optional values explicitly.

6. **Error Handling**  
   Handle errors explicitly and gracefully. Never silently swallow errors or expose sensitive information in error messages.

7. **Security First**  
   Validate external inputs, protect sensitive data, and never hardcode secrets, credentials, or API keys.

8. **Test Before Completion**  
   Add or update tests for changed functionality. Run relevant tests, linting, and type checks before considering a task complete.