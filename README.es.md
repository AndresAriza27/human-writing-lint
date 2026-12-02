# human-writing-lint

Un linter para textos que suenan a IA. Funciona en español e inglés y te dice la línea exacta: rayas, `no solo X, sino Y`, preguntas retóricas de bisagra, verbos vacíos de marketing y lo demás.

```bash
npx github:AndresAriza27/human-writing-lint contenido/
```

![Salida de human-writing-lint en una terminal](docs/terminal.png)

*[Read it in English](README.md).*

## Por qué existe

En [Aures Software](https://www.auressoftware.com) escribimos las páginas de sitios web para negocios pequeños (barberías, consultorios odontológicos, firmas de abogados) y redactamos con asistentes de IA. Los borradores salen rápido, pero el lector nota los patrones igual. El dueño de una barbería en Zipaquirá no le cree a una página que suena como todas las demás.

Por eso escribimos una guía de lo que hay que evitar y revisábamos cada página contra ella a mano. Esta herramienta es esa revisión, automática. Corre en CI sobre nuestra propia documentación, este README incluido.

## Qué marca

Errores (el comando sale con código 1):

- Raya y semirraya, el rasgo más frecuente
- `no solo… sino también` y `no es un gasto, es una inversión`
- La pregunta de bisagra: `¿El resultado? Más clientes`
- Restos de chat: `¡Claro!`, `Espero que esto te sirva`, `¿Listo para…?`
- Emojis en el texto

Advertencias:

- Verbos vacíos en todas sus formas: `potenciar`, `impulsar`, `transformar`, `elevar`, `revolucionar`
- Arranques de relleno: `en la era digital`, `hoy en día`, `en el mundo actual`
- Muletillas: `sin duda`, `cabe destacar`, `es importante señalar`
- Cierres escolares: `en resumen`, `en conclusión`, `en definitiva`
- Clichés: `llevar tu marca al siguiente nivel`, `marcar la diferencia`, `dar el salto`
- Jerga: `sinergia`, `disruptivo`, `soluciones integrales`, `aliado estratégico`
- Calcos del inglés: `hace sentido`, `aplicar para un trabajo`, `jugar un rol`
- Títulos con Mayúscula en Cada Palabra
- Tres o más de `clave`, `crucial`, `fundamental` en el mismo párrafo
- En inglés: `delve`, `leverage`, `seamless`, `serves as`, `it's worth noting` y similares

`hwlint --rules` muestra la lista completa. No revisa bloques de código, código en línea, enlaces, URLs ni etiquetas HTML.

## Cómo se usa

```bash
# Una carpeta
npx github:AndresAriza27/human-writing-lint contenido/

# Solo reglas en español, y que falle con más de 5 advertencias
npx github:AndresAriza27/human-writing-lint contenido/ --lang es --max-warnings 5

# Un borrador que acabas de copiar
pbpaste | npx github:AndresAriza27/human-writing-lint --stdin
```

Para ignorar una línea a propósito (una cita textual, por ejemplo), pon `<!-- hwlint-disable-next-line -->` encima. La configuración va en `.hwlintrc.json`; hay un ejemplo en [hwlintrc.example.json](hwlintrc.example.json). El [README en inglés](README.md) tiene todas las opciones y la GitHub Action.

## Lo que no hace

No detecta textos escritos por IA ni sabe quién escribió algo. Una persona también escribe «crucial». Señala patrones para que alguien decida.

Tampoco juzga el ritmo (párrafos del mismo largo, frases calcadas), las tríadas ni si una frase dice algo. Eso sigue siendo trabajo de un editor. La regla que más ayuda no la puede revisar una máquina: que cada frase pueda ser falsa. «Hacemos webs rápidas» no se puede comprobar; «la página carga en 1,8 s en un celular con 4G» sí.

## Sobre Aures

Lo hizo [Andrés Ariza](https://github.com/AndresAriza27) en [Aures Software](https://www.auressoftware.com), un estudio web en Zipaquirá, Colombia. Hacemos páginas web a la medida para negocios pequeños y escribimos cada página para quien la va a leer. Si quieres eso para tu negocio, [escríbenos](mailto:hola@auressoftware.com).

También de Aures: [ship-check](https://github.com/AndresAriza27/ship-check), que revisa un sitio web antes de publicarlo.

Licencia MIT
