---
description: "Check TypeScript compilation errors with optional exclusions. Use after making TypeScript changes to verify compilation."
---

# Check TypeScript Errors

Run TypeScript type checking and report errors.

## Usage

```bash
# Check all errors
npx tsc --noEmit 2>&1 | grep "error TS"

# Check and count
npx tsc --noEmit 2>&1 | grep "error TS" | wc -l

# Check with exclusions
npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "auth\|mfa\|webauth"
```

## Parameters

- `exclude_patterns`: Patterns to exclude from error output (optional)
- `count_only`: Return only error count (optional, default: false)
- `directory`: Directory to run check in (optional, default: current)

## Example

```bash
# Check TS errors excluding auth modules
npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "src/domain/auth\|src/domain/user-profile"
```
