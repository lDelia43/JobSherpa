# JobSherpa — Documento de requerimientos y definición de MVP

## 1. Resumen ejecutivo

JobSherpa es una plataforma web que ayuda a desarrolladores de software a encontrar
empleo combinando tres capas: descubrimiento de vacantes con matching de perfil,
verificación de skill real, y preparación de entrevista técnica específica según
lo que pide cada empresa.

El diferencial frente a un agregador tradicional (LinkedIn, Indeed, Computrabajo)
no es el descubrimiento de vacantes — eso ya está resuelto por jugadores grandes —
sino la capa de preparación y verificación que reduce la incertidumbre del proceso
de entrevista y ayuda a diferenciarse en un mercado saturado de candidatos.

## 2. Problema que resuelve

- Caída marcada en la oferta de puestos junior en desarrollo de software, mientras
  crecen las vacantes para perfiles sénior.
- Saturación de portfolios y CVs generados con ayuda de IA, difíciles de
  diferenciar entre sí tanto para el candidato como para quien contrata.
- Incertidumbre del candidato sobre qué le van a preguntar en la entrevista
  técnica de cada empresa puntual.
- Búsqueda dispersa entre múltiples sitios sin una capa de preparación integrada.

## 3. Alcance del MVP

### 3.1 Incluido en el MVP

| Módulo | Descripción |
|---|---|
| Perfil de usuario | Formulario simple: stack/skills, seniority, ubicación/remoto, tipo de rol. Opcional: link de GitHub o texto de CV pegado. |
| Ingesta de vacantes | Worker con cron que consume fuentes con API oficial o endpoint público (ver sección 5). Normalización a un schema único y cacheo en Postgres. |
| Matching | Embeddings del perfil vs. embeddings de cada vacante cacheada + filtros duros (ubicación, seniority) + ranking por similitud. |
| Prep de entrevista (versión simple) | Al seleccionar una vacante, análisis del posting vía IA para generar temario de estudio + banco de preguntas típicas según el stack detectado. |
| Verificación de skill real | Conexión con GitHub (API pública, solo lectura) para derivar una señal de actividad real, más un reto técnico auto-evaluado por stack, calificado automáticamente en un entorno de ejecución aislado (sandbox). Se muestra como parte del perfil verificado. |
| Selección de proveedor de IA (BYOK) | El usuario elige y carga su propia API key: Claude, OpenAI, o cualquier endpoint compatible con el formato de OpenAI. Tier gratuito limitado con key propia de la plataforma como fallback. |
| Analytics mínimo | Retención, feature más usada, tiempo activo promedio del usuario. |
| Frontend | Aplicación web (no app nativa). |
| Monetización | Ninguna en esta fase — producto gratuito para benchmarking de uso. |

### 3.2 Explícitamente fuera del MVP

- Base de datos comunitaria de "cómo entrevista cada empresa".
- Cualquier modelo de monetización (suscripción, ads, B2B).
- App nativa / notificaciones push.
- Soporte multi-idioma o multi-país (arranca en Argentina/LatAm, remoto).
- Scraping de plataformas con login obligatorio (LinkedIn).
- Ejecución de modelos de IA locales/self-hosted (ej. Ollama en la máquina del usuario).

## 4. Requerimientos funcionales

1. El usuario debe poder crear y editar su perfil sin necesidad de autenticación
   compleja para probar el producto (fricción mínima en el MVP).
2. El sistema debe ingerir vacantes de forma centralizada (un solo proceso backend),
   nunca mediante requests en tiempo real disparados por cada usuario.
3. El sistema debe evitar procesar vacantes duplicadas entre corridas de ingesta
   (upsert por fuente + id externo).
4. El usuario debe poder ver un ranking de vacantes ordenado por similitud con su
   perfil, con filtros de ubicación/remoto y seniority.
5. El usuario debe poder generar, para una vacante puntual, un temario de estudio
   y un banco de preguntas relacionado al stack de esa vacante.
6. El usuario debe poder configurar qué proveedor de IA usar y cargar su propia
   API key de forma segura.
7. El sistema debe registrar métricas de uso (retención, feature usage) desde el
   día uno, sin exponer datos personales identificables en los reportes agregados.
8. El usuario debe poder conectar su cuenta de GitHub (solo lectura de datos
   públicos) para que el sistema derive una señal de actividad real: lenguajes
   principales, consistencia de aportes y calidad general de los proyectos.
9. El usuario debe poder resolver un reto técnico acorde a su stack, y el
   sistema debe calificarlo automáticamente ejecutando el código en un entorno
   aislado (sandbox), sin acceso a la red ni al sistema de archivos del host.

### 4.1 Criterios de aceptación

| # | Requerimiento | Criterio de aceptación |
|---|---|---|
| 1 | Perfil de usuario | Un usuario nuevo completa el formulario de perfil en menos de 2 minutos y puede editarlo o eliminarlo después. |
| 2 | Ingesta centralizada | Ningún endpoint del frontend dispara requests hacia Adzuna/Greenhouse/Lever; solo el worker lo hace, en el cron definido. |
| 3 | Sin duplicados | Correr la ingesta dos veces seguidas no genera filas duplicadas para la misma vacante (verificable por conteo antes/después). |
| 4 | Ranking de matches | Dado un perfil de prueba, el sistema devuelve una lista ordenada por similitud, filtrable por ubicación/remoto y seniority. |
| 5 | Prep de entrevista | Para una vacante seleccionada, se genera un temario y un banco de preguntas coherente con el stack detectado en el posting. |
| 6 | BYOK | El usuario puede guardar una API key de al menos dos proveedores distintos (ej. Claude y OpenAI) y el sistema la usa en las siguientes llamadas sin pedirla de nuevo. |
| 7 | Métricas | Existe un reporte (aunque sea interno) de retención y uso por módulo, sin nombres ni emails visibles en ese reporte. |
| 8 | Conexión con GitHub | Al conectar una cuenta de GitHub real, el sistema muestra al menos un dato de señal (ej. lenguajes principales) derivado de repos públicos. |
| 9 | Reto técnico auto-evaluado | Un usuario puede enviar una solución a un reto de su stack y recibe un resultado automático (aprobado/no aprobado + detalle) sin intervención manual. |

## 5. Requerimientos no funcionales / restricciones legales

Estas restricciones vienen de un análisis explícito de riesgo hecho antes de
definir el MVP, y no deben relajarse sin revisar de nuevo el motivo:

- **Prohibido el scraping directo de plataformas con login obligatorio y ToS que
  lo prohíba expresamente** (LinkedIn es el caso principal). El riesgo no es solo
  bloqueo técnico de cuenta/IP: hay antecedentes de LinkedIn persiguiendo
  legalmente a herramientas de este tipo, incluyendo intermediarios.
- **Fuentes permitidas para el MVP**: APIs oficiales con rate limit conocido
  (Adzuna) y endpoints públicos de ATS pensados para consumo automatizado
  (Greenhouse, Lever). Scraping de páginas públicas sin login queda como fuente
  complementaria de bajo volumen, nunca como pilar del producto.
- **Nunca autenticar con la sesión/cookies real de un usuario** para automatizar
  acceso a una plataforma de terceros — el riesgo se traslada a la cuenta del
  usuario y expone a la empresa a responsabilidad legal por cada cuenta afectada.
- **Centralización de la ingesta**: un solo proceso hace requests moderados
  (cada 1-6 hs por fuente) hacia las fuentes externas; todos los usuarios
  consultan la base propia, nunca las fuentes originales en vivo. Esto reduce el
  volumen de requests hacia terceros en varios órdenes de magnitud.
- **Redistribución**: si en el futuro se evalúa una fuente cuyo ToS prohíbe
  republicar contenido a terceros, no debe integrarse como pilar del producto,
  aunque el scraping en sí sea técnicamente viable.
- **API keys de IA de terceros (BYOK)**: deben almacenarse encriptadas en la base
  de datos, nunca en texto plano, y nunca exponerse al frontend después de
  guardadas.
- **Alcance mínimo de OAuth de GitHub**: la conexión con GitHub debe pedir solo
  permisos de lectura de datos públicos (perfil, repos públicos). Acceder a
  repos privados requeriría un consentimiento explícito adicional, separado del
  login normal, y no es parte del MVP.
- **Ejecución aislada de código de terceros**: el código que el usuario envía en
  los retos técnicos debe correr en un entorno de sandbox sin acceso a la red ni
  al sistema de archivos del host, con límites de tiempo y memoria por
  ejecución. Nunca se ejecuta código de usuario en el mismo proceso o contenedor
  que el backend principal.

## 6. Arquitectura (resumen)

![Diagrama de arquitectura de JobSherpa](./jobsherpa-arquitectura.svg)

Versión en texto del mismo flujo, por si el archivo de imagen no se visualiza
correctamente en el visor donde se abra este documento:

```
Fuentes de vacantes              Tu perfil + GitHub
(Adzuna, Greenhouse, Lever)       y retos técnicos
        │                                │
        ▼                                ▼
Worker + cache                  Verificación de skill
(normaliza en Postgres)         (GitHub + retos + sandbox)
        │                                │
        └────────────┬───────────────────┘
                      ▼
   Motor de matching + IA (embeddings, ranking, prep, skill score)
                      │                    ▲
                      ▼                    │
                Frontend web      Proveedor de IA (BYOK)
```

### 6.1 Stack tecnológico recomendado

| Capa | Recomendación | Motivo |
|---|---|---|
| Backend / worker | NestJS (TypeScript) | Ya es el stack que domina el equipo; buena estructura para separar providers, cron jobs y API en módulos. |
| Frontend | Next.js (React) | SEO (relevante para descubrimiento orgánico), server components para el dashboard de matching, mismo lenguaje que el backend. |
| ORM | Prisma | Migraciones versionadas, tipado end-to-end contra el schema de Postgres, `upsert` nativo (clave para la ingesta sin duplicados). Alternativa si se prefiere algo más liviano: Drizzle ORM. |
| Base de datos | PostgreSQL | Relacional, soporta bien el volumen esperado en el MVP; con la extensión `pgvector` puede además almacenar embeddings sin sumar otro motor de base de datos. |
| Búsqueda semántica / embeddings | `pgvector` sobre el mismo Postgres (MVP) | Evita introducir un motor de vectores dedicado (Pinecone, Weaviate) antes de necesitarlo por volumen; migrar a un motor dedicado solo si el matching se vuelve cuello de botella de performance. |
| Cron / colas | BullMQ (sobre Redis) o cron jobs nativos del hosting | Para la ingesta periódica, para desacoplar llamadas a IA del request del usuario, y para encolar la ejecución de retos técnicos sin bloquear al usuario mientras el código corre en el sandbox. |
| Integración con GitHub | GitHub REST API (OAuth de solo lectura, scope público) | Para derivar la señal de actividad real sin pedir permisos de más (ver sección 5). |
| Sandbox de ejecución de código | Judge0 (self-hosted) o Piston API | Ejecuta el código de los retos técnicos de forma aislada, sin acceso a red ni filesystem del host — necesario para calificar automáticamente sin exponer la infraestructura a código no confiable. |
| Hosting backend + DB | Railway o Render | Despliegue simple, Postgres administrado incluido, sin la complejidad de configurar infraestructura propia en esta etapa. |
| Hosting frontend | Vercel | Integración nativa con Next.js, despliegue por git push, capa gratuita suficiente para el MVP. |
| CI/CD | GitHub Actions | Ya usado en el trabajo del usuario; correr tests y linters antes de cada deploy. |
| Autenticación | Auth.js (NextAuth) o Clerk | Evita construir auth desde cero; soportan login social (Google/GitHub) que reduce fricción para el perfil del usuario. |
| Monitoreo / logs | Sentry (errores) + logs del propio hosting | Suficiente para el volumen del MVP, sin sumar herramientas de observabilidad pesadas todavía. |
| Encriptación de API keys (BYOK) | Librería estándar de cifrado simétrico (ej. `node:crypto` con AES-256-GCM) + master key en variable de entorno del servidor | Cumple el requerimiento de la sección 5 de no guardar keys en texto plano. |

**Nota sobre escalar más adelante**: ninguna de estas elecciones es una pared —
Postgres con `pgvector` alcanza cómodamente para miles de vacantes y usuarios;
recién si el matching se vuelve lento o el volumen de vacantes crece en órdenes
de magnitud tiene sentido evaluar un motor de vectores dedicado o separar el
worker en un servicio propio.

## 7. Modelo de datos (entidad principal: vacante normalizada)

| Campo | Tipo | Notas |
|---|---|---|
| id | uuid | interno |
| externalId | string | id original en la fuente |
| source | string | "adzuna" \| "greenhouse" \| "lever" |
| title | string | |
| company | string | |
| description | text | |
| location | string? | |
| remote | boolean | |
| salaryMin / salaryMax | int? | cuando la fuente lo expone |
| url | string | link original a la vacante |
| postedAt | datetime? | |

Restricción de unicidad: `(source, externalId)`, para evitar duplicados en
corridas de ingesta repetidas.

**Señal de GitHub** (`GithubSignal`): `userId`, `mainLanguages`, `publicRepoCount`,
`contributionConsistency` (métrica simple, ej. semanas activas en el último año),
`lastAnalyzedAt`. Se recalcula periódicamente, no en cada visita al perfil.

**Intento de reto técnico** (`ChallengeAttempt`): `id`, `userId`, `challengeId`,
`stack`, `code` (el envío del usuario), `passed` (boolean), `score`,
`submittedAt`. El campo `code` se trata como dato sensible del usuario: no se
comparte ni se usa para otro fin que calificar ese intento (ver sección 11).

## 8. Flujo de usuario principal

1. El usuario entra a la web y ve la propuesta de valor (no es un buscador más,
   es una guía de todo el proceso).
2. Carga su perfil: stack, seniority, ubicación/remoto, y opcionalmente un link
   de GitHub o el texto de su CV.
3. Conecta su cuenta de GitHub y/o resuelve un reto técnico de su stack, sumando
   una señal de skill verificado a su perfil.
4. Configura su proveedor de IA (carga su propia API key) o continúa con el
   tier gratuito limitado.
5. Ve el dashboard con el ranking de vacantes matcheadas, y puede filtrar por
   ubicación/remoto y seniority.
6. Selecciona una vacante de interés.
7. Genera el temario de estudio y el banco de preguntas de prep para esa
   vacante puntual.
8. Vuelve periódicamente a revisar nuevos matches (el motor de retención del
   producto).

Este flujo es el que se debe poder completar de punta a punta para considerar
el MVP funcionalmente completo (ver checklist en la sección 15).

## 9. Métricas a trackear en la fase gratuita

- Usuarios que vuelven a usar el producto (retención semanal/mensual).
- Qué módulo usan más: solo ven matches vs. entran a la prep de entrevista.
- Tasa de usuarios que conectan GitHub o completan el reto técnico (adopción de
  la verificación de skill, y si esa fricción inicial afecta la retención).
- Tiempo promedio activo antes de dejar de usar el producto (posible proxy de
  "consiguió trabajo" o "abandonó").
- Volumen de requests por fuente por hora (para vigilar que se mantenga dentro
  de límites seguros, no por usuario).

Estas métricas son las que definen si, y en qué forma, se introduce
monetización más adelante (sección 3.2).

## 10. Diseño y experiencia de usuario

### 10.1 Dirección de diseño

Minimalista, cálida y con estilo propio — lo opuesto a un dashboard corporativo
genérico. El objetivo es que alguien que está en un momento de ansiedad real
(buscando trabajo) sienta una herramienta calma y cuidada, no una planilla de
Excel con pretensiones de SaaS. La referencia conceptual es el nombre del
producto: un sherpa no apura, guía con calma y conocimiento — eso debería
sentirse en cada pantalla.

### 10.2 Paleta de colores (pastel, sin tonos estridentes)

| Rol | Color | Hex | Uso |
|---|---|---|---|
| Fondo base | Arena cálida | `#F6F3EC` | Fondo general de la app, nunca blanco puro. |
| Primario | Salvia | `#8FA692` | Elementos principales, estados activos, el "hilo" que conecta perfil → matching → prep. |
| Secundario | Azul piedra | `#8CA3B0` | Bloques de información secundaria, badges de "remoto", "seniority". |
| Acento cálido | Terracota suave | `#D9A882` | Único uso: la acción principal por pantalla (ej. "Preparar entrevista"). Se usa con moderación, nunca como color de fondo grande. |
| Texto principal | Grafito | `#3A3A36` | Texto de lectura, nunca negro puro. |
| Texto secundario | Gris cálido | `#8B8880` | Metadatos, fechas, textos de apoyo. |

Regla de uso: nunca más de dos colores de esta paleta compitiendo por atención en
una misma pantalla. El acento terracota se reserva para una sola acción por
vista — si todo es importante, nada lo es.

### 10.3 Tipografía

- **Display** (títulos, nombre del producto): una serif contemporánea con
  carácter propio (ej. Fraunces o Newsreader) — aporta calidez y distingue al
  producto de la tipografía sans genérica que usa la mayoría de productos SaaS.
- **Cuerpo** (texto de lectura, formularios): una sans humanista legible (ej.
  Inter o Public Sans) — limpia, sin personalidad que compita con la display.
- **Utilitaria/mono** (stack tecnológico de una vacante, tags de skills): una
  monoespaciada discreta (ej. IBM Plex Mono), solo para fragmentos cortos.

Escala de tamaños simple y consistente (ej. 14 / 16 / 20 / 28 / 40px), evitando
saltos arbitrarios entre pantallas.

### 10.4 Layout y componentes

- Mucho espacio en blanco (o "en arena", dado el fondo cálido) — la densidad de
  información es enemiga de la sensación de calma que se busca.
- Vacantes como tarjetas individuales, no filas de tabla — cada una con
  suficiente aire, no una grilla apretada.
- Bordes redondeados suaves y consistentes en todos los componentes (tarjetas,
  botones, inputs) para reforzar la sensación amigable, sin caer en el extremo
  "burbuja" (radios moderados, no exagerados).
- Sin sombras marcadas ni gradientes llamativos — superficies planas, la
  jerarquía se logra con espaciado y color, no con efectos.
- Estados vacíos (ej. "todavía no cargaste tu perfil") tratados como una
  invitación a actuar, no un error — con el tono cálido y directo que define el
  producto.

### 10.5 Elemento de firma (lo que hace reconocible al producto)

Un motivo visual de "sendero": una línea sutil y punteada que conecta
visualmente los tres pasos del producto (perfil → vacantes matcheadas → prep de
entrevista) a lo largo del dashboard, como el trazo de un camino de montaña en
un mapa. No es decorativo porque encierra la idea central del producto: no es
un buscador, es un camino guiado. Se usa con moderación — un trazo fino, no una
ilustración literal de montañas.

### 10.6 Tono de la copy (textos de la interfaz)

- Voz activa y directa: "Preparar entrevista", no "Enviar solicitud de
  preparación".
- Nombrar las cosas como las reconoce quien las usa, no como las llama el
  sistema: "tu perfil", no "tu registro de usuario".
- Los mensajes de error explican qué pasó y cómo seguir, sin un tono
  robótico ni tampoco sobre-disculparse.
- Consistencia de vocabulario: si un botón dice "Guardar perfil", el mensaje de
  confirmación dice "Perfil guardado" — nunca sinónimos distintos para la misma
  acción.

### 10.7 Base de calidad no negociable

- Responsive real hasta mobile (gran parte de la búsqueda de empleo se hace
  desde el celular).
- Foco de teclado visible en todos los elementos interactivos.
- Se respeta `prefers-reduced-motion` en cualquier animación o transición.

## 11. Privacidad y manejo de datos personales

- **Datos que se recopilan**: información de perfil (skills, seniority,
  ubicación), opcionalmente un link de GitHub o texto de CV, y el email usado
  para autenticación. Principio de minimización: no se pide más de lo
  estrictamente necesario para el matching y la prep de entrevista.
- **API keys de IA (BYOK)**: se almacenan encriptadas (ver sección 6.1) y nunca
  se exponen al frontend después de guardarse.
- **Datos de verificación de skill**: la conexión con GitHub usa solo el scope
  de lectura pública (ver sección 5). El código enviado en los retos técnicos
  (`ChallengeAttempt.code`) se usa exclusivamente para calificar ese intento —
  nunca se comparte con terceros ni se usa para entrenar modelos.
- **Derecho a eliminar datos**: el usuario debe poder borrar su perfil y todos
  los datos asociados en cualquier momento, no solo desactivar la cuenta.
- **Sin venta ni compartición de datos**: no se comparten ni venden datos de
  perfil a terceros, ni siquiera anonimizados, sin consentimiento explícito —
  esto es especialmente sensible porque el público objetivo suele estar en un
  momento vulnerable (buscando empleo activamente).
- **Política de privacidad**: debe existir un documento simple y claro,
  publicado antes de abrir el producto a usuarios reales, explicando qué se
  recopila y para qué se usa.

## 12. Supuestos y dependencias

- Se asume acceso continuo y estable a las APIs de Adzuna, Greenhouse y Lever;
  un cambio en sus términos o límites de uso puede requerir ajustar fuentes.
- Se asume que el usuario cuenta con, o puede conseguir fácilmente, una API key
  de al menos un proveedor de IA compatible — o se apoya en el tier gratuito
  limitado con la key propia de la plataforma.
- Se asume foco inicial en el nicho Argentina/LatAm remoto; el volumen de
  vacantes relevante depende de que las fuentes elegidas cubran ese nicho
  razonablemente bien.
- El matching semántico depende de la disponibilidad de un modelo de embeddings
  accesible a través del proveedor de IA que el usuario configure.
- Se asume disponibilidad de un servicio de sandbox de ejecución de código
  confiable (self-hosted o de terceros) para calificar los retos técnicos de
  forma segura; si ese servicio tiene downtime, el reto técnico queda
  temporalmente no disponible sin afectar al resto del producto.

## 13. Futuras mejoras / roadmap posterior al MVP (no comprometido, sujeto a validación)

### 13.1 Corto plazo (una vez validado el uso del MVP)

- **Profundizar el análisis de GitHub**: pasar de métricas superficiales
  (lenguajes, consistencia de aportes) a una revisión real de arquitectura y
  calidad de código vía LLM, una vez validado que la versión básica aporta valor.
- **Más fuentes de ingesta**: sumar RemoteOK, Jooble, Arbeitnow u otras APIs/RSS
  públicas para ampliar cobertura sin tocar scraping directo.
- **Notificaciones**: email cuando aparece un match nuevo por encima de cierto
  umbral de similitud, para no depender de que el usuario entre a mirar.
- **Filtro de nicho LatAm-remoto**: lectura fina de cada posting para detectar
  "acepta candidatos de LatAm / paga en USD / no requiere sponsorship" — algo que
  hoy ningún agregador genérico resuelve bien.

### 13.2 Mediano plazo

- **Base de datos comunitaria de procesos de entrevista por empresa**: usuarios
  que ya pasaron por el proceso de una empresa suben qué les preguntaron; la IA
  estructura esa información. Requiere masa crítica de usuarios antes de aportar
  valor real (ver riesgos, sección 14).
- **Evaluación de modelo de monetización**: freemium sobre la capa de
  verificación/prep de entrevista, o modelo B2B invertido cobrando a empresas por
  acceso a candidatos ya verificados.
- **Soporte a más proveedores de IA compatibles** (OpenRouter, Groq, etc.) además
  de Claude/OpenAI, ampliando las opciones de BYOK.

### 13.3 Largo plazo / exploratorio

- **Ads** como ingreso complementario, solo si hay tráfico orgánico relevante —
  nunca como pilar de monetización (ver evaluación de la sección 14).
- **App nativa o PWA** si surge demanda real de notificaciones push que el email
  no cubra bien.
- **Soporte multi-idioma / multi-país**, expandiendo más allá de Argentina/LatAm
  remoto una vez validado el nicho inicial.
- **Migración del matching a un motor de vectores dedicado** si el volumen de
  vacantes o usuarios hace que `pgvector` deje de ser suficiente en performance.

## 14. Riesgos identificados

- **Adquisición de usuarios** es el cuello de botella principal, no la
  construcción del producto — se compite por atención sin la red ni el
  presupuesto de marketing de los incumbentes.
- El hueco de mercado identificado es real pero angosto: hay competidores
  parciales (Interview Query, Pramp, Glassdoor) cubriendo partes del problema.
- La pieza de mayor valor a largo plazo (data comunitaria de procesos de
  entrevista) depende de una masa crítica de usuarios que no existe al inicio.
- BYOK reduce el costo de operar la IA pero agrega fricción de configuración
  para usuarios no técnicos.
- **Incluir la verificación de skill completa (GitHub + retos auto-evaluados)
  desde el MVP** alarga el timeline antes de validar la hipótesis central
  (matching + prep) y mezcla la fricción de esa verificación con la medición de
  si el matching por sí solo retiene usuarios (ver métricas, sección 9). También
  suma superficie de riesgo de seguridad — ejecutar código de terceros en un
  sandbox — que antes no existía en el alcance original del MVP.

## 15. Checklist de lanzamiento del MVP (Definition of Done)

- [ ] Perfil de usuario: se puede crear, editar y eliminar por completo.
- [ ] Ingesta corriendo en cron contra al menos Adzuna + un board de
      Greenhouse, con upsert verificado sin duplicados.
- [ ] Matching devolviendo un ranking coherente para al menos un perfil de
      prueba real, con filtros de ubicación/remoto y seniority funcionando.
- [ ] Prep de entrevista generando temario + preguntas para al menos 3 stacks
      distintos.
- [ ] Selección de proveedor de IA (BYOK) funcionando con al menos dos
      proveedores (ej. Claude y OpenAI).
- [ ] Conexión con GitHub funcionando y derivando al menos una señal básica de
      actividad real (lenguajes principales, consistencia de aportes).
- [ ] Al menos un reto técnico por stack principal soportado, con calificación
      automática funcionando.
- [ ] Sandbox de ejecución de código verificado: sin acceso a red ni al
      sistema de archivos del host, con límites de tiempo y memoria por corrida.
- [ ] API keys almacenadas encriptadas, nunca visibles en el frontend después
      de guardarse.
- [ ] Analítica mínima registrando retención y uso por módulo, sin datos
      personales identificables en los reportes.
- [ ] Política de privacidad básica redactada y publicada.
- [ ] Diseño aplicando la paleta, tipografía y elemento de firma definidos en
      la sección 10.
- [ ] Responsive verificado en mobile, con foco de teclado visible y
      `prefers-reduced-motion` respetado.
- [ ] El flujo de usuario completo (sección 8) se puede recorrer de punta a
      punta sin errores.

## 16. Glosario

- **BYOK** ("Bring Your Own Key"): el usuario provee su propia credencial de
  API en vez de depender de la de la plataforma.
- **Embeddings**: representación numérica de un texto que permite medir
  similitud semántica entre dos contenidos (ej. perfil vs. vacante).
- **Upsert**: operación que actualiza un registro si ya existe, o lo crea si
  no, evitando duplicados.
- **ATS** ("Applicant Tracking System"): sistema que usan las empresas para
  gestionar sus procesos de selección (ej. Greenhouse, Lever).
- **Seniority**: nivel de experiencia de un perfil (junior, semi-senior,
  senior).
- **Ranking por similitud**: orden de resultados según qué tan parecido es el
  contenido de la vacante al perfil del usuario, medido con embeddings.
- **Sandbox (de ejecución de código)**: entorno aislado donde se ejecuta código
  no confiable sin acceso a la red ni al sistema de archivos del host, usado
  para calificar los retos técnicos de forma segura.
