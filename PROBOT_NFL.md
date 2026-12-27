# Pronto · NFL y ProBot 5.2

La vista de NFL usa partidos.json. El archivo de fútbol y el historial local se mantienen por separado. La aplicación no consulta a la casa ni a X al abrirse. Cada jornada es una captura de prepartido.

## Actualizar la cartelera

1. Preparar los juegos desde los datos deportivos anteriores al inicio. Registrar las muestras de QB y de rol, las distribuciones de 10,000 corridas, las variantes y el corte. El motor de partido recibe los pares de anotaciones enteras del muestreo por mitades y prórroga. No calcula puntos a partir de líneas.
2. Comparar precios y contratos exactos. Usar dos o más referencias externas con ambos lados a la misma línea para ajustar. Los ejemplos de otras jornadas no son entradas válidas. Una aprobación necesita revisión y precio confirmado.
3. Preparar una jornada con slateTitle, updatedAt y games. Cada juego conserva sus mercados evaluados con un id global y gameId, box score, análisis, antecedentes y fuentes. El archivo de la jornada publicada documenta la forma de estos campos. El método build_partidos_json deriva la lista picks de games[].markets y comprueba su coherencia. Si se aporta una lista preexistente debe coincidir.
4. Compilar desde una jornada evaluada con `python3 probot_engine_v52.py jornada_evaluada.json -o partidos.json`. La orden valida evaluaciones existentes. No descarga estadísticas, no simula por sí sola la jornada y no sustituye la revisión deportiva. Publicar el archivo validado en este mismo repositorio. El script histórico motor_cuantitativo.py corresponde a la versión 5.1.
5. Comprobar en la página el número de partidos, precios, motivos de veto, box score y filtros. El radar usa las mismas fichas y distribuciones que la cartelera. Un error al leer o conciliar datos deja vacía la jornada para evitar mostrar ejemplos o aprobaciones anteriores.

## Lectura de la jornada

Los momios corresponden a Playdoit en el corte indicado. Una prop individual se contrasta con la simulación conjunta del partido. La estimación ajustada se calcula sobre resultados sin devolución. El retorno esperado excluye la parte devuelta y depende del modelo. Antes del inicio aún pueden cambiar participaciones, lesiones, clima y precios. No se asignan montos automáticos.
