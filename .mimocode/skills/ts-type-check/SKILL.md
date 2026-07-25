---
name: ts-type-check
description: "TypeScript type checking with configurable exclusions. Use when you need to check TypeScript compilation errors while excluding specific directories or files. Useful for incremental type checking during refactoring or when certain modules have known issues."
---

# TypeScript Type Check

A skill for running TypeScript type checking with configurable exclusions.

## When to Use

- After making TypeScript changes to verify compilation
- When you need to check errors in specific parts of the codebase
- During refactoring when some modules have known issues
- Before committing to ensure no new type errors

## Basic Usage

```bash
# Check all TypeScript errors
npx tsc --noEmit 2>&1 | grep "error TS"

# Check and count errors
npx tsc --noEmit 2>&1 | grep "error TS" | wc -l
```

## With Exclusions

When you need to exclude specific directories or files:

```bash
# Exclude specific directories
npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "dir1\|dir2\|dir3"

# Exclude specific files
npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "file1.ts\|file2.ts"
```

## Common Patterns

### Check specific directory only
```bash
npx tsc --noEmit 2>&1 | grep "error TS" | grep "src/specific-dir"
```

### Exclude multiple patterns
```bash
npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "auth\|mfa\|webauth\|user-device"
```

### Count errors by type
```bash
npx tsc --noEmit 2>&1 | grep "error TS" | sed 's/.*\(TS[0-9]*\).*/\1/' | sort | uniq -c | sort -rn
```

## Configuration

The skill can be configured with:
- `exclude_patterns`: Array of patterns to exclude from error output
- `include_patterns`: Array of patterns to include (overrides exclude)
- `count_only`: Boolean to return only error count
- `error_types`: Array of specific TS error codes to filter (e.g., ["TS2345", "TS2322"])

## Example Workflow

1. Make TypeScript changes
2. Run type check with exclusions for known issues
3. Fix any new errors
4. Repeat until clean
