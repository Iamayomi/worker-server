#!/bin/bash

# ============================================================================
# Worker Server Database Migration Script
# ============================================================================
# Safe database migration script for staging/production deployments
# Prevents the TypeORM synchronization issues we experienced in development
# ============================================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Load environment variables from .env if present
if [ -f .env ]; then
    echo -e "${YELLOW}Loading environment variables from .env${NC}"
    set -o allexport
    # shellcheck disable=SC1091
    source .env
    set +o allexport
    echo ""
fi

# Database connection parameters
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_USER=${DB_USERNAME:-postgres}
DB_NAME=${DB_NAME:-worker_db}
DB_PASSWORD=${DB_PASSWORD:-${PGPASSWORD:-myserver}}
DB_URL=${DATABASE_URL:-"postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"}
FORCE_RESEED=${FORCE_RESEED:-false}
ADMIN_DB=${ADMIN_DB:-postgres}

# Export password for libpq tools (psql)
export PGPASSWORD="${DB_PASSWORD}"

psql_cmd() {
    psql \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    --dbname="${DB_NAME}" \
    "$@"
}

psql_admin_cmd() {
    psql \
    --host="${DB_HOST}" \
    --port="${DB_PORT}" \
    --username="${DB_USER}" \
    --dbname="${ADMIN_DB}" \
    "$@"
}

echo -e "${GREEN}Worker Server Database Migration${NC}"
echo "======================================"
echo "Database: ${DB_NAME}"
echo "Host: ${DB_HOST}:${DB_PORT}"
echo ""

if [ "${FORCE_RESEED}" = "true" ]; then
    echo -e "${YELLOW}FORCE_RESEED enabled - dropping and recreating ${DB_NAME}${NC}"
    # Terminate existing connections to the target database to allow DROP
    psql_admin_cmd -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='${DB_NAME}' AND pid <> pg_backend_pid();" >/dev/null 2>&1 || true
    psql_admin_cmd -c "DROP DATABASE IF EXISTS \"${DB_NAME}\";" >/dev/null
    psql_admin_cmd -c "CREATE DATABASE \"${DB_NAME}\" OWNER \"${DB_USER}\";" >/dev/null
    echo -e "${GREEN}Database ${DB_NAME} recreated${NC}"
    echo ""
fi

# Function to run SQL file
run_migration() {
    local file=$1
    local description=$2
    
    echo -e "${YELLOW}Running: ${description}${NC}"
    
    if [ -f "$file" ]; then
        if psql_cmd -f "$file" -v ON_ERROR_STOP=1; then
            echo -e "${GREEN}${description} completed successfully${NC}"
        else
            echo -e "${RED}${description} failed${NC}"
            exit 1
        fi
    else
        echo -e "${YELLOW}File not found: ${file} - skipping${NC}"
    fi
    echo ""
}

# Check database connectivity
echo -e "${YELLOW}Checking database connectivity...${NC}"
if psql_cmd -c "SELECT 1;" > /dev/null 2>&1; then
    echo -e "${GREEN}Database connection successful${NC}"
else
    echo -e "${RED}Cannot connect to database${NC}"
    echo "Please check your database connection parameters"
    exit 1
fi
echo ""

# In FORCE_RESEED mode, rely on TypeORM metadata to rebuild schema
if [ "${FORCE_RESEED}" = "true" ]; then
    echo -e "${GREEN}Running TypeORM schema synchronization (drop + recreate)...${NC}"
    export TS_NODE_PROJECT="${TS_NODE_PROJECT:-tsconfig.json}"
    export TS_NODE_COMPILER_OPTIONS="${TS_NODE_COMPILER_OPTIONS:-{\"module\":\"CommonJS\"}}"

    if pnpm exec ts-node -r tsconfig-paths/register scripts/typeorm-sync.ts; then
        echo -e "${GREEN}Schema synchronized successfully${NC}"
        exit 0
    else
        echo -e "${RED}TypeORM schema synchronization failed${NC}"
        exit 1
    fi
fi

# Run migrations in order
echo -e "${GREEN}Running database migrations...${NC}"
echo ""

for file in $(ls migrations/*.sql | sort); do
  description=$(basename "$file")
  run_migration "$file" "$description"
done

echo -e "${GREEN}All migrations completed successfully!${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Verify all tables exist: psql \"${DB_URL}\" -c \"\\dt\""
echo "2. Start your application with DB_SYNCHRONIZE=false"
echo "3. Run application health checks"
echo ""
