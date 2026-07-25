---
name: python-syntax-check
description: "Python syntax validation using AST parsing. Use when you need to verify Python code syntax without running it. Useful for checking multiple files or validating code before execution."
---

# Python Syntax Check

A skill for validating Python syntax using AST parsing.

## When to Use

- After writing or modifying Python code
- Before executing scripts to catch syntax errors
- When validating multiple Python files
- During code review to ensure syntactic correctness

## Basic Usage

```bash
# Check single file
python3 -c "import ast; ast.parse(open('file.py').read()); print('Syntax OK')"

# Check with uv
uv run python -c "import ast; ast.parse(open('file.py').read()); print('Syntax OK')"
```

## Check Multiple Files

```bash
# Check all Python files in a directory
for f in *.py; do python3 -c "import ast; ast.parse(open('$f').read())" && echo "$f: OK" || echo "$f: FAIL"; done

# Using glob
python3 -c "
import glob
for f in glob.glob('src/**/*.py', recursive=True):
    try:
        ast.parse(open(f).read())
        print(f'{f}: OK')
    except SyntaxError as e:
        print(f'{f}: FAIL - {e}')
"
```

## With uv (Recommended)

```bash
# Check syntax using uv
uv run python -c "import ast; ast.parse(open('file.py').read()); print('Syntax OK')"

# Check multiple files
uv run python -c "
import ast, glob
for f in glob.glob('src/**/*.py', recursive=True):
    try:
        ast.parse(open(f).read())
        print(f'{f}: OK')
    except SyntaxError as e:
        print(f'{f}: FAIL - {e}')
"
```

## Common Patterns

### Check specific directory
```bash
uv run python -c "
import ast, glob
for f in glob.glob('src/domain/**/*.py', recursive=True):
    try:
        ast.parse(open(f).read())
        print(f'{f}: OK')
    except SyntaxError as e:
        print(f'{f}: FAIL - {e}')
"
```

### Check and count errors
```bash
uv run python -c "
import ast, glob
errors = 0
for f in glob.glob('src/**/*.py', recursive=True):
    try:
        ast.parse(open(f).read())
    except SyntaxError:
        errors += 1
print(f'Total errors: {errors}')
"
```

### Exclude patterns
```bash
uv run python -c "
import ast, glob
for f in glob.glob('src/**/*.py', recursive=True):
    if 'test' in f or '__pycache__' in f:
        continue
    try:
        ast.parse(open(f).read())
        print(f'{f}: OK')
    except SyntaxError as e:
        print(f'{f}: FAIL - {e}')
"
```

## Configuration

The skill can be configured with:
- `directory`: Directory to check (default: current)
- `pattern`: Glob pattern for files (default: **/*.py)
- `exclude`: Patterns to exclude (e.g., ["test", "__pycache__"])
- `count_only`: Boolean to return only error count

## Example Workflow

1. Write or modify Python code
2. Run syntax check on changed files
3. Fix any syntax errors
4. Proceed with execution or testing
