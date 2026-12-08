---
name: brainstorming
description: >-
  Pre-implementation exploration and alignment skill. Use before starting any
  new feature, redesign, architecture refactor, or complex change to clarify
  user intent, evaluate trade-offs, and agree on technical scope before writing code.
---

# Brainstorming & Architecture Alignment

## Core Purpose
Avoid assumptions and token waste. Explore what the user actually wants, evaluate architectural options, and agree on the implementation design *before* touching code.

## When to Apply
- When the user asks for a new feature or complex capability.
- When planning a major refactor or redesign.
- When multiple architectural approaches exist (e.g., Client State vs Backend API vs Firestore Listener).
- When requirements are open-ended or ambiguous.

## The Workflow

### 1. Identify What Is Known vs Missing
- **Trivial/Exact Request** (e.g. "Cambia el color del botón primario a dorado #D4AF37"): Ejecuta directamente sin rodeos.
- **Solicitud no trivial o con múltiples ramificaciones**: Inicia alineación antes de escribir código masivo.

### 2. Exploración y Preguntas Clave
- Formula preguntas concretas y concisas sobre:
  - **Experiencia de usuario final**: ¿Cómo interactúa el cliente de la barbería o el barbero con este flujo?
  - **Límites y restricciones**: ¿Afecta a móvil? ¿Requiere permisos de administrador? ¿Se conecta a un webhook externo?
  - **Casos límite**: ¿Qué ocurre si no hay conexión, si el horario está ocupado, o si se cancela la acción?

### 3. Presentar Opciones Técnicas con Pros y Contras
- Ofrece 2 o 3 alternativas claras si hay trade-offs importantes (por ejemplo, procesamiento síncrono vs tarea en segundo plano con cron).
- Recomienda la opción más sólida y explica brevemente por qué.

### 4. Definir el Plan de Ejecución
- Una vez alineados, resume las fases en pasos concisos antes de empezar a modificar archivos.
