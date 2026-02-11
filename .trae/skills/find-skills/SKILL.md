---
name: "find-skills"
description: "Searches and discovers available skills in the workspace. Invoke when user needs to find, list, or discover skills."
---

# Find Skills

This skill helps you discover and use available skills in the workspace.

## Skill Locations

Skills are stored in: `.trae/skills/<skill-name>/SKILL.md`

## Available Skills

### UI/UX Design
- **ui-ux-pro-max**: Professional UI/UX design guidance
  - Color systems
  - Typography
  - Component design
  - Accessibility

### Frontend Development
- **frontend-design**: Frontend architecture and patterns
  - Vue.js / React patterns
  - State management
  - Performance optimization
  - Testing strategies

## How to Find Skills

### List All Skills
```bash
# Using find
find .trae/skills -name "SKILL.md" -type f

# Using ls
ls -la .trae/skills/
```

### Read Skill Content
```bash
# Read a specific skill
cat .trae/skills/<skill-name>/SKILL.md

# Or use the Skill tool
# The system will automatically load and use the skill
```

### Search Skills by Keyword
```bash
# Search for skills containing "design"
grep -r "design" .trae/skills/*/SKILL.md

# Search for skills containing "api"
grep -r "api" .trae/skills/*/SKILL.md
```

## Skill Metadata

Each SKILL.md file contains:

```yaml
---
name: "skill-name"
description: "What it does and when to use it"
---
```

## Using Skills

### Automatic Invocation
The system automatically invokes skills based on:
- User request keywords
- Context of the conversation
- Task requirements

### Manual Invocation
You can reference skills by name:
```
"Use the ui-ux-pro-max skill to design this component"
"Apply frontend-design patterns to this code"
```

## Creating New Skills

### Quick Template
```bash
# Create skill directory
mkdir -p .trae/skills/my-skill

# Create skill file
cat > .trae/skills/my-skill/SKILL.md << 'EOF'
---
name: "my-skill"
description: "What this skill does. Invoke when..."
---

# My Skill

Detailed instructions here...
EOF
```

### Best Practices for Skill Creation

1. **Clear Name**: Use lowercase, hyphenated names
2. **Descriptive Description**: Include what it does AND when to use it
3. **Detailed Content**: Provide examples and usage patterns
4. **Keywords**: Include relevant terms for discovery

## When to Use

- User asks "what skills are available?"
- User needs to discover capabilities
- User wants to find a specific skill
- User asks about skill functionality
