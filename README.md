# Crisis Core

Simulador médico táctico para el navegador. Carlos sufre un infarto y la evacuación tarda 4:28: tienes que mantenerlo con vida dando órdenes con botones o por escrito.

**[Jugar en el navegador](https://juanreyes20.github.io/crisis-core/)**

> Es un juego con medicina simplificada. No sirve como formación ni como consejo médico.

## Cómo se juega

- **Botones:** morfina, oxígeno, desfibrilar y RCP.
- **Texto:** habla con el paciente («¿Te duele?») o pide aspirina, nitroglicerina, adrenalina o penicilina.
- **Expediente:** contiene datos que cambian lo que puedes administrar. El reloj no se detiene mientras lo lees.
- **Final:** ganas si Carlos sigue con pulso cuando llega la evacuación. El informe muestra rango, puntos y errores.

## Ponerlo en marcha

Necesitas Node.js 20 o posterior.

```bash
npm install
npm run dev
```

Abre http://localhost:8080. No hacen falta claves ni base de datos.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Prueba el motor y el intérprete de órdenes |
| `npm run build` | Comprueba los tipos y genera `dist/` |
| `npm run lint` | Revisa el código |

## Cómo está hecho

React, TypeScript, Vite, Tailwind CSS y componentes de shadcn/ui.

- `src/game/engine.ts`: reglas del paciente, en funciones puras. Cada segundo, `tick` calcula el nuevo estado; `applyAction` aplica una orden.
- `src/game/commands.ts`: interpreta el texto por palabras clave, sin IA.
- `src/hooks/use-game.ts`: une el motor con React y lleva el reloj.
- `src/components/`: monitor, registro, acciones, expediente e informe.

El motor no usa azar: las mismas órdenes en los mismos momentos dan siempre el mismo resultado.

## Pendiente

- Respuestas del paciente con IA, a través de un servidor para no exponer la clave.
- Sonido del monitor.
- Más pacientes y casos.

La interfaz inicial se generó con Lovable.
