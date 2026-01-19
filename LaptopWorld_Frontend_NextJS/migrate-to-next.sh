#!/bin/bash

# Script to migrate React Router components to Next.js

echo "Starting migration from React Router to Next.js..."

# Create backup
cp -r src src_backup
echo "✓ Created backup at src_backup/"

# Find all TypeScript/TSX files in src/components and src/pages
find src/components src/pages -type f \( -name "*.tsx" -o -name "*.ts" \) | while read file; do
  echo "Processing: $file"

  # Replace imports
  sed -i 's/import { Link, useNavigate }/import Link from "next\/link"\nimport { useRouter }/g' "$file"
  sed -i 's/import { Link }/import Link/g' "$file"
  sed -i 's/import { useNavigate }/import { useRouter }/g' "$file"
  sed -i 's/from "react-router-dom"/from "next\/navigation"/g' "$file"

  # Replace useNavigate with useRouter
  sed -i 's/const navigate = useNavigate()/const router = useRouter()/g' "$file"
  sed -i 's/navigate(\([^)]*\))/router.push(\1)/g' "$file"

  # Replace Link to= with Link href=
  sed -i 's/<Link to=/<Link href=/g' "$file"

  # Add "use client" directive for files that use hooks
  if grep -q "useState\|useEffect\|useRouter\|useContext" "$file" && ! grep -q '"use client"' "$file"; then
    sed -i '1s/^/"use client";\n\n/' "$file"
  fi
done

echo "✓ Migration completed!"
echo "Note: Please review the changes and test thoroughly."
