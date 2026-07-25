---
description: "Verify that no EMRO references remain in the codebase. Use when cleaning up legacy code or ensuring brand consistency."
---

# Verify No EMRO References

Check that no EMRO-related references remain in the specified directory.

## Usage

```bash
# Check notification-service
grep -rn "emro\|EMRO\|Emro\|ambulance\|trip\|billing" /home/kennis/Desktop/trading-agent/notification-service/src --include="*.ts" 2>/dev/null | head -5

# Check any directory
grep -rn "emro\|EMRO\|Emro\|ambulance\|trip\|billing" <directory> --include="*.ts" 2>/dev/null | head -5
```

## Parameters

- `directory`: Directory to search (default: current directory)
- `file_pattern`: File pattern to search (default: *.ts)

## Example

```bash
# Verify no EMRO references in notification-service
grep -rn "emro\|EMRO\|Emro\|ambulance\|trip\|billing" /home/kennis/Desktop/trading-agent/notification-service/src --include="*.ts" 2>/dev/null | head -5
```
