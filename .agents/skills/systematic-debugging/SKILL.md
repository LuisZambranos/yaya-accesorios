---
name: systematic-debugging
description: >-
  Strict root-cause debugging methodology. Use whenever investigating bugs,
  unexpected behaviors, failed operations, duplicate bookings, webhook issues,
  or build errors before attempting any code fix.
---

# Systematic Debugging

## Core Principle
**ALWAYS find the root cause before attempting fixes. Symptom patches are failure.**

## The Iron Law
```
NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST
```
If Phase 1 is incomplete, do NOT propose code edits or quick patches.

---

## The Four Phases

### Phase 1: Root Cause Investigation
**BEFORE touching any code:**
1. **Read Error Messages & Logs Completely:**
   - Stack traces, exact line numbers, Firestore error codes, HTTP status codes.
   - Do not assume what happened; verify what the log actually says.
2. **Reproduce Consistently:**
   - Document the exact sequence of events, payloads, state conditions, and role permissions.
   - If intermittent (e.g. race conditions in appointment booking), trace concurrency and lifecycle timings.
3. **Check Recent Changes:**
   - Inspect `git diff` or recent commits touching the affected module.
4. **Instrument Across Boundaries:**
   - When data travels across layers (Client Component → Service → Vercel Function → Firestore / External API):
     - Log what enters the boundary.
     - Log what leaves the boundary.
     - Identify exactly which layer corrupts or drops the data.
5. **Trace to the Source:**
   - Do not patch null checks where the error explodes; trace backward to find where the invalid value originated.

### Phase 2: Pattern Analysis
1. **Find Working Counterparts:**
   - Look at working services or components in the codebase (e.g., how other Firestore transactions or webhook handlers work).
2. **Compare Differences:**
   - Identify discrepancies in parameter types, auth tokens, headers, or state updates.
3. **Understand Invariants:**
   - What preconditions does the function expect? (e.g., date formats, user authentication, document existence).

### Phase 3: Hypothesis & Verification
1. **Formulate a Clear Hypothesis:**
   - "The bug occurs because condition X causes state Y when event Z happens."
2. **Test Minimally:**
   - Prove the hypothesis with targeted reproduction before applying a full refactor.

### Phase 4: Fix Implementation & Regression Defense
1. **Fix at the Origin:**
   - Correct the root logic, not just the symptom.
2. **Defend Against Regressions:**
   - Ensure edge cases (offline, null values, network timeout, double clicks) are properly handled.
3. **Verify End-to-End:**
   - Validate that the fix resolves the original problem without breaking dependent flows.
