---
name: tech-stack
description: Approved technology stack and engineering conventions (React, TypeScript, Vite, FastAPI). Use when choosing a stack, writing a spec's design section, scaffolding a project or reviewing code.
---

# Tech stack standards (v1)

Default to these choices. A spec may deviate only with a stated reason, listed under Flagged Concerns.

## Front end
- React with TypeScript in strict mode. Function components and hooks only.
- Vite for dev server and build. npm as package manager; commit package-lock.json.
- Vitest for unit tests. React Testing Library for component behavior when a component has logic worth testing.
- ESLint and Prettier. CI gates: typecheck, lint, test, build.
- Plain CSS with custom properties (or CSS modules). No CSS framework unless the spec justifies it.
- Keep domain logic in framework-free TypeScript modules (no React imports) so it is unit-testable.

## Back end (only when the spec needs a service)
- Python with FastAPI and Pydantic models for every request and response.
- pytest for tests; ruff for lint and format; type hints throughout.
- REST conventions: plural nouns for resources, correct HTTP verbs and status codes, versioned base path (/api/v1), JSON errors with a consistent shape. FastAPI's generated OpenAPI doc is the API contract and is committed or published with the repo.
- Do not add a backend to a feature that can be client-only.

## Dependencies
- Every runtime dependency is named in the spec with a reason, pinned through the lockfile, and checked for advisories (npm audit / pip-audit) in CI.
- Prefer the platform and the standard library over new packages.
- Use current stable major versions at project start; record them in CLAUDE.md.

## Repo layout
- src/ for app code, test files beside or mirroring src, docs/ for intent.md, spec.md, plan.md, policies/ for policy skills, .github/workflows/ for CI.

## Review checklist
- Does the spec's stack match this skill, or justify each deviation?
- Are all four CI gates (typecheck, lint, test, build) defined?
- Is any dependency or backend added without need?
