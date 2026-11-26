-- =============================================================================
-- BASE DE DATOS: doctora_db
-- Proyecto: Consultorio Dra. Sandra Torres
-- Charset: utf8mb4 (soporta emojis y caracteres especiales en español)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS doctora_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE doctora_db;

-- =============================================================================
-- SECCIÓN 1: TABLAS PRINCIPALES
-- =============================================================================

-- -----------------------------------------------------------------------------
-- TABLA: pacientes
-- Fuente: formulario en /actividad (Activity.jsx)
-- Campos del form: nombreCompleto, edad, genero, profesion, telefono,
--                  email, estrato, facultad, semestre, motivoConsulta
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pacientes (
    id                INT          AUTO_INCREMENT PRIMARY KEY,
    nombreCompleto    VARCHAR(255) NOT NULL,
    email             VARCHAR(255) NOT NULL,
    telefono          VARCHAR(20)  NOT NULL,
    edad              TINYINT UNSIGNED NOT NULL,          -- 0-255, suficiente para edad
    genero            ENUM('hombre', 'mujer', 'otro') NOT NULL,
    estrato           TINYINT UNSIGNED NOT NULL,          -- 1-6
    profesion         ENUM(
                        'medico', 'estudiante', 'ingeniero', 'abogado',
                        'psicologo', 'enfermero', 'docente', 'administrador',
                        'contador', 'otro'
                      ) NOT NULL,
    -- Campos condicionales (solo visibles cuando profesion = 'estudiante')
    facultad          ENUM(
                        'medicina', 'ingenieria_sistemas', 'ingenieria_industrial',
                        'derecho', 'psicologia', 'enfermeria', 'administracion',
                        'contaduria', 'otra'
                      ) NULL,                             -- NULL si no es estudiante
    semestre          TINYINT UNSIGNED NULL,              -- 1-12, NULL si no es estudiante
    motivoConsulta    TEXT         NULL,                  -- Opcional según el form
    fecha_registro    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Índices para las consultas más frecuentes del dashboard
    INDEX idx_email          (email),
    INDEX idx_fecha_registro (fecha_registro),
    INDEX idx_genero         (genero),
    INDEX idx_estrato        (estrato),
    INDEX idx_profesion      (profesion),


) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Pacientes registrados desde el formulario de evaluación';


-- -----------------------------------------------------------------------------
-- TABLA: citas
-- Fuente: AppointmentModal.jsx → POST /api/calendar/book
-- Un paciente puede tener muchas citas (1:N)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS citas (
    id              INT          AUTO_INCREMENT PRIMARY KEY,
    paciente_id     INT          NOT NULL,
    fecha_cita      DATETIME     NULL,
    estado          ENUM('pendiente', 'confirmada', 'cancelada', 'completada')
                                 NOT NULL DEFAULT 'pendiente',
    google_event_id VARCHAR(255) NULL,                   -- ID del evento en Google Calendar
    fecha_creacion  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Clave foránea: si se borra el paciente, se borran sus citas
    CONSTRAINT fk_citas_paciente
        FOREIGN KEY (paciente_id) REFERENCES pacientes(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    INDEX idx_paciente_id (paciente_id),
    INDEX idx_estado      (estado),
    INDEX idx_fecha_cita  (fecha_cita)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Citas agendadas via Google Calendar';


-- -----------------------------------------------------------------------------
-- TABLA: visitas
-- Registra cada visita al sitio web para analytics del dashboard
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS visitas (
    id           INT          AUTO_INCREMENT PRIMARY KEY,
    ip_address   VARCHAR(45)  NULL,    -- IPv4 (15 chars) o IPv6 (45 chars)
    pagina       VARCHAR(255) NULL,    -- Ruta visitada: '/', '/acerca-de', etc.
    navegador    VARCHAR(255) NULL,
    dispositivo  VARCHAR(50)  NULL,    -- 'mobile', 'desktop', 'tablet'
    sesion_id    VARCHAR(255) NULL,    -- UUID de sesión para identificar usuarios únicos
    fecha_visita DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_fecha_visita (fecha_visita),
    INDEX idx_pagina       (pagina),
    INDEX idx_sesion_id    (sesion_id)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Registro de visitas para analytics del dashboard admin';


-- -----------------------------------------------------------------------------
-- TABLA: admin_usuarios
-- Credenciales de acceso al panel administrativo
-- Las contraseñas se almacenan como hash pbkdf2:sha256 (via Werkzeug)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_usuarios (
    id             INT          AUTO_INCREMENT PRIMARY KEY,
    usuario        VARCHAR(255) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,    -- Hash pbkdf2:sha256 generado por Werkzeug
    email          VARCHAR(255) NULL,
    activo         TINYINT(1)   NOT NULL DEFAULT 1,
    fecha_creacion DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultimo_login   DATETIME     NULL,

    UNIQUE KEY uq_usuario (usuario)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Usuarios administradores del panel';


-- -----------------------------------------------------------------------------
-- TABLA: reportes_generados
-- Guarda los reportes personalizados generados desde el ReportBuilder
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reportes_generados (
    id               INT          AUTO_INCREMENT PRIMARY KEY,
    admin_id         INT          NOT NULL,
    nombre_reporte   VARCHAR(255) NULL,
    filtros          JSON         NULL,    -- {"genero":"mujer","estrato":"2",...}
    resultado        JSON         NULL,    -- Array de pacientes que coincidieron
    formato          VARCHAR(50)  NOT NULL DEFAULT 'json',
    fecha_generacion DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_reportes_admin
        FOREIGN KEY (admin_id) REFERENCES admin_usuarios(id)
        ON DELETE CASCADE,

    INDEX idx_admin_id         (admin_id),
    INDEX idx_fecha_generacion (fecha_generacion)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Reportes generados por los administradores';


-- -----------------------------------------------------------------------------
-- TABLA: audit_log
-- Historial de todas las operaciones realizadas por admins en la BD
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
    id               INT          AUTO_INCREMENT PRIMARY KEY,
    admin_id         INT          NULL,    -- NULL si el sistema lo genera automáticamente
    tabla_modificada VARCHAR(255) NOT NULL,
    tipo_operacion   ENUM('CREATE', 'UPDATE', 'DELETE', 'READ') NOT NULL,
    registro_id      INT          NULL,
    datos_antes      JSON         NULL,    -- Estado del registro antes del cambio
    datos_despues    JSON         NULL,    -- Estado del registro después del cambio
    razon            VARCHAR(500) NULL,
    fecha_cambio     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ip_address       VARCHAR(45)  NULL,

    CONSTRAINT fk_audit_admin
        FOREIGN KEY (admin_id) REFERENCES admin_usuarios(id)
        ON DELETE SET NULL,

    INDEX idx_admin_id       (admin_id),
    INDEX idx_tabla          (tabla_modificada),
    INDEX idx_fecha_cambio   (fecha_cambio),
    INDEX idx_tipo_operacion (tipo_operacion)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Registro de auditoría de cambios en la base de datos';


-- -----------------------------------------------------------------------------
-- TABLA: system_logs
-- Logs técnicos del servidor (errores, warnings, info)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_logs (
    id                INT          AUTO_INCREMENT PRIMARY KEY,
    nivel_log         ENUM('DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL')
                                   NOT NULL DEFAULT 'INFO',
    componente        VARCHAR(255) NULL,    -- 'AUTH', 'CALENDAR', 'CHATBOT', etc.
    mensaje           TEXT         NULL,
    datos_adicionales JSON         NULL,
    usuario_id        INT          NULL,
    ip_address        VARCHAR(45)  NULL,
    user_agent        VARCHAR(500) NULL,
    fecha_log         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_nivel_log  (nivel_log),
    INDEX idx_componente (componente),
    INDEX idx_fecha_log  (fecha_log)

) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Logs del sistema generados por el backend';


-- =============================================================================
-- SECCIÓN 2: VISTAS (VIEWS)
-- Las vistas son consultas guardadas que el dashboard admin consume directamente.
-- Ventaja: el frontend solo llama a la vista, no necesita saber el SQL complejo.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- VISTA: v_resumen_dashboard
-- KPIs principales del panel admin (tarjetas superiores del AdminDashboard)
-- Uso: SELECT * FROM v_resumen_dashboard
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_resumen_dashboard AS
SELECT
    -- Total histórico
    (SELECT COUNT(*) FROM pacientes)                                           AS total_pacientes,
    (SELECT COUNT(*) FROM visitas)                                             AS total_visitas,
    (SELECT COUNT(*) FROM citas WHERE estado = 'pendiente')                    AS citas_pendientes,
    (SELECT COUNT(*) FROM citas WHERE estado = 'confirmada')                   AS citas_confirmadas,
    (SELECT COUNT(*) FROM citas WHERE estado = 'completada')                   AS citas_completadas,
    (SELECT COUNT(*) FROM citas WHERE estado = 'cancelada')                    AS citas_canceladas,

    -- Últimos 30 días
    (SELECT COUNT(*) FROM pacientes
     WHERE fecha_registro >= DATE_SUB(NOW(), INTERVAL 30 DAY))                AS nuevos_pacientes_mes,
    (SELECT COUNT(*) FROM visitas
     WHERE fecha_visita >= DATE_SUB(NOW(), INTERVAL 30 DAY))                  AS visitas_mes,
    (SELECT COUNT(*) FROM citas
     WHERE fecha_creacion >= DATE_SUB(NOW(), INTERVAL 30 DAY))                AS citas_mes,

    -- Última semana
    (SELECT COUNT(*) FROM pacientes
     WHERE fecha_registro >= DATE_SUB(NOW(), INTERVAL 7 DAY))                 AS nuevos_pacientes_semana,

    -- Tasa de completación: completadas / (completadas + pendientes + confirmadas)
    ROUND(
        (SELECT COUNT(*) FROM citas WHERE estado = 'completada') * 100.0 /
        NULLIF((SELECT COUNT(*) FROM citas WHERE estado IN ('completada','pendiente','confirmada')), 0)
    , 1)                                                                       AS tasa_completacion_pct;


-- -----------------------------------------------------------------------------
-- VISTA: v_citas_con_paciente
-- Citas unidas con datos del paciente — tabla principal del tab "Próximas Citas"
-- Uso: SELECT * FROM v_citas_con_paciente WHERE estado = 'pendiente' ORDER BY fecha_cita LIMIT 10
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_citas_con_paciente AS
SELECT
    c.id                                        AS cita_id,
    c.estado,
    c.fecha_cita,
    c.google_event_id,
    c.fecha_creacion,
    p.id                                        AS paciente_id,
    p.nombreCompleto                            AS paciente_nombre,
    p.email                                     AS paciente_email,
    p.telefono                                  AS paciente_telefono,
    p.edad                                      AS paciente_edad,
    p.genero                                    AS paciente_genero,
    p.estrato                                   AS paciente_estrato,
    p.profesion                                 AS paciente_profesion,
    p.facultad                                  AS paciente_facultad,
    p.semestre                                  AS paciente_semestre,
    -- Días restantes hasta la cita (negativo = pasada)
    DATEDIFF(c.fecha_cita, NOW())               AS dias_para_cita,
    -- Hora de la cita en formato legible
    DATE_FORMAT(c.fecha_cita, '%d/%m/%Y %H:%i') AS fecha_cita_formato
FROM citas c
INNER JOIN pacientes p ON c.paciente_id = p.id;


-- -----------------------------------------------------------------------------
-- VISTA: v_distribucion_genero
-- Conteo de pacientes por género — gráfica de torta del dashboard
-- Uso: SELECT * FROM v_distribucion_genero
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_distribucion_genero AS
SELECT
    genero,
    COUNT(*)                                    AS total,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM pacientes), 1) AS porcentaje
FROM pacientes
GROUP BY genero
ORDER BY total DESC;


-- -----------------------------------------------------------------------------
-- VISTA: v_distribucion_estrato
-- Conteo de pacientes por estrato socioeconómico
-- Uso: SELECT * FROM v_distribucion_estrato
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_distribucion_estrato AS
SELECT
    estrato,
    CONCAT('Estrato ', estrato)                 AS label,
    COUNT(*)                                    AS total,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM pacientes), 1) AS porcentaje
FROM pacientes
GROUP BY estrato
ORDER BY estrato ASC;


-- -----------------------------------------------------------------------------
-- VISTA: v_distribucion_profesion
-- Pacientes agrupados por profesión
-- Uso: SELECT * FROM v_distribucion_profesion
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_distribucion_profesion AS
SELECT
    profesion,
    COUNT(*)                                    AS total,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM pacientes), 1) AS porcentaje
FROM pacientes
GROUP BY profesion
ORDER BY total DESC;


-- -----------------------------------------------------------------------------
-- VISTA: v_distribucion_edad
-- Pacientes agrupados en rangos de edad (para gráfica de barras)
-- Uso: SELECT * FROM v_distribucion_edad
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_distribucion_edad AS
SELECT
    CASE
        WHEN edad < 18              THEN 'Menor de 18'
        WHEN edad BETWEEN 18 AND 24 THEN '18-24'
        WHEN edad BETWEEN 25 AND 34 THEN '25-34'
        WHEN edad BETWEEN 35 AND 44 THEN '35-44'
        WHEN edad BETWEEN 45 AND 54 THEN '45-54'
        WHEN edad BETWEEN 55 AND 64 THEN '55-64'
        ELSE '65 o más'
    END                                         AS rango_edad,
    CASE
        WHEN edad < 18              THEN 1
        WHEN edad BETWEEN 18 AND 24 THEN 2
        WHEN edad BETWEEN 25 AND 34 THEN 3
        WHEN edad BETWEEN 35 AND 44 THEN 4
        WHEN edad BETWEEN 45 AND 54 THEN 5
        WHEN edad BETWEEN 55 AND 64 THEN 6
        ELSE 7
    END                                         AS orden,
    COUNT(*)                                    AS total
FROM pacientes
GROUP BY rango_edad, orden
ORDER BY orden;


-- -----------------------------------------------------------------------------
-- VISTA: v_pacientes_estudiantes
-- Solo los pacientes que son estudiantes, con sus datos académicos
-- Uso en ReportBuilder cuando el filtro profesion = 'estudiante'
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_pacientes_estudiantes AS
SELECT
    p.id,
    p.nombreCompleto,
    p.email,
    p.telefono,
    p.edad,
    p.genero,
    p.estrato,
    p.facultad,
    p.semestre,
    p.motivoConsulta,
    p.fecha_registro,
    -- Indica si tiene cita agendada
    COUNT(c.id)                                 AS total_citas,
    MAX(c.fecha_cita)                           AS ultima_cita
FROM pacientes p
LEFT JOIN citas c ON p.id = c.paciente_id
WHERE p.profesion = 'estudiante'
GROUP BY p.id;


-- -----------------------------------------------------------------------------
-- VISTA: v_registro_diario_pacientes
-- Pacientes registrados por día — gráfica de líneas de actividad
-- Uso: SELECT * FROM v_registro_diario_pacientes WHERE fecha >= '2025-01-01'
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_registro_diario_pacientes AS
SELECT
    DATE(fecha_registro)                        AS fecha,
    COUNT(*)                                    AS nuevos_pacientes,
    SUM(COUNT(*)) OVER (ORDER BY DATE(fecha_registro)) AS acumulado
FROM pacientes
GROUP BY DATE(fecha_registro)
ORDER BY fecha ASC;


-- -----------------------------------------------------------------------------
-- VISTA: v_citas_por_semana
-- Citas agrupadas por semana — útil para detectar temporadas de alta demanda
-- Uso: SELECT * FROM v_citas_por_semana ORDER BY anio DESC, semana DESC LIMIT 12
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_citas_por_semana AS
SELECT
    YEAR(fecha_cita)                            AS anio,
    WEEK(fecha_cita, 1)                         AS semana,
    -- Lunes de esa semana (para etiqueta en el eje X)
    DATE_FORMAT(
        DATE_SUB(fecha_cita, INTERVAL (WEEKDAY(fecha_cita)) DAY),
        '%d/%m/%Y'
    )                                           AS semana_inicio,
    COUNT(*)                                    AS total_citas,
    SUM(estado = 'completada')                  AS completadas,
    SUM(estado = 'cancelada')                   AS canceladas,
    SUM(estado IN ('pendiente','confirmada'))    AS pendientes
FROM citas
WHERE fecha_cita IS NOT NULL
GROUP BY anio, semana, semana_inicio
ORDER BY anio DESC, semana DESC;


-- -----------------------------------------------------------------------------
-- VISTA: v_visitas_por_pagina
-- Qué páginas del sitio reciben más tráfico
-- Uso: SELECT * FROM v_visitas_por_pagina
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_visitas_por_pagina AS
SELECT
    pagina,
    COUNT(*)                                    AS total_visitas,
    COUNT(DISTINCT sesion_id)                   AS visitantes_unicos,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM visitas), 1) AS porcentaje
FROM visitas
WHERE pagina IS NOT NULL
GROUP BY pagina
ORDER BY total_visitas DESC;


-- -----------------------------------------------------------------------------
-- VISTA: v_visitas_por_dispositivo
-- Distribución desktop / mobile / tablet
-- Uso: SELECT * FROM v_visitas_por_dispositivo
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_visitas_por_dispositivo AS
SELECT
    COALESCE(dispositivo, 'desconocido')        AS dispositivo,
    COUNT(*)                                    AS total,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM visitas), 1) AS porcentaje
FROM visitas
GROUP BY dispositivo
ORDER BY total DESC;


-- -----------------------------------------------------------------------------
-- VISTA: v_audit_reciente
-- Últimas 100 acciones de admins — tabla de auditoría en el panel
-- Uso: SELECT * FROM v_audit_reciente LIMIT 50
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_audit_reciente AS
SELECT
    al.id,
    al.tipo_operacion,
    al.tabla_modificada,
    al.registro_id,
    al.razon,
    al.ip_address,
    al.fecha_cambio,
    DATE_FORMAT(al.fecha_cambio, '%d/%m/%Y %H:%i:%s') AS fecha_formato,
    au.usuario                                  AS admin_usuario,
    al.datos_antes,
    al.datos_despues
FROM audit_log al
LEFT JOIN admin_usuarios au ON al.admin_id = au.id
ORDER BY al.fecha_cambio DESC
LIMIT 100;


-- =============================================================================
-- SECCIÓN 3: CONSULTAS FRECUENTES DEL PANEL ADMIN
-- Guardadas como comentarios documentados para referencia del backend.
-- Estas consultas se usan directamente en los endpoints de Flask.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- CONSULTA: KPIs para la tarjeta de estadísticas del dashboard
-- Endpoint: GET /api/dashboard/estadisticas
-- -----------------------------------------------------------------------------
/*
SELECT * FROM v_resumen_dashboard;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Próximas 10 citas (tab "Próximas Citas" del AdminDashboard)
-- Endpoint: GET /api/dashboard/citas-proximas
-- -----------------------------------------------------------------------------
/*
SELECT *
FROM v_citas_con_paciente
WHERE estado IN ('pendiente', 'confirmada')
  AND fecha_cita >= NOW()
ORDER BY fecha_cita ASC
LIMIT 10;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Reporte personalizado con filtros dinámicos (ReportBuilder)
-- Endpoint: POST /api/reportes/personalizado
-- Los filtros se aplican dinámicamente en Python; aquí la forma base:
-- -----------------------------------------------------------------------------
/*
SELECT
    id, nombreCompleto, email, telefono, edad,
    genero, estrato, profesion, facultad, semestre,
    motivoConsulta, fecha_registro
FROM pacientes
WHERE
    (genero     = :genero     OR :genero     IS NULL)
    AND (estrato = :estrato    OR :estrato    IS NULL)
    AND (edad   >= :edad_min   OR :edad_min   IS NULL)
    AND (edad   <= :edad_max   OR :edad_max   IS NULL)
    AND (profesion = :profesion OR :profesion IS NULL)
    AND (facultad  = :facultad  OR :facultad  IS NULL)
    AND (fecha_registro >= :fecha_inicio OR :fecha_inicio IS NULL)
    AND (fecha_registro <= :fecha_fin    OR :fecha_fin    IS NULL)
ORDER BY fecha_registro DESC;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Gráfica de distribución demográfica completa
-- Endpoint: GET /api/analisis/demografia
-- -----------------------------------------------------------------------------
/*
SELECT 'genero'    AS dimension, genero    AS valor, total, porcentaje FROM v_distribucion_genero
UNION ALL
SELECT 'estrato'   AS dimension, label     AS valor, total, porcentaje FROM v_distribucion_estrato
UNION ALL
SELECT 'profesion' AS dimension, profesion AS valor, total, porcentaje FROM v_distribucion_profesion;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Evolución de registros en un rango de fechas
-- Endpoint: GET /api/analisis/distribucion?fecha_inicio=X&fecha_fin=Y
-- -----------------------------------------------------------------------------
/*
SELECT fecha, nuevos_pacientes, acumulado
FROM v_registro_diario_pacientes
WHERE fecha BETWEEN :fecha_inicio AND :fecha_fin
ORDER BY fecha ASC;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Buscar paciente por email o nombre (buscador del dashboard)
-- -----------------------------------------------------------------------------
/*
SELECT id, nombreCompleto, email, telefono, edad, genero, estrato, profesion, fecha_registro
FROM pacientes
WHERE nombreCompleto LIKE CONCAT('%', :termino, '%')
   OR email          LIKE CONCAT('%', :termino, '%')
ORDER BY fecha_registro DESC
LIMIT 20;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Historial completo de citas de un paciente
-- -----------------------------------------------------------------------------
/*
SELECT * FROM v_citas_con_paciente
WHERE paciente_id = :paciente_id
ORDER BY fecha_cita DESC;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Pacientes sin cita agendada (posibles seguimientos)
-- -----------------------------------------------------------------------------
/*
SELECT p.id, p.nombreCompleto, p.email, p.telefono, p.fecha_registro
FROM pacientes p
LEFT JOIN citas c ON p.id = c.paciente_id
WHERE c.id IS NULL
ORDER BY p.fecha_registro DESC;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Citas del día actual
-- -----------------------------------------------------------------------------
/*
SELECT *
FROM v_citas_con_paciente
WHERE DATE(fecha_cita) = CURDATE()
ORDER BY fecha_cita ASC;
*/

-- -----------------------------------------------------------------------------
-- CONSULTA: Logs de errores recientes (System Logs panel)
-- -----------------------------------------------------------------------------
/*
SELECT nivel_log, componente, mensaje, ip_address, fecha_log
FROM system_logs
WHERE nivel_log IN ('ERROR', 'CRITICAL', 'WARNING')
ORDER BY fecha_log DESC
LIMIT 50;
*/


-- =============================================================================
-- SECCIÓN 4: DATOS INICIALES (SEED)
-- =============================================================================

-- Admin inicial
-- Usuario: dra.sandra
-- Contraseña: Sandra2025!
INSERT IGNORE INTO admin_usuarios (usuario, password_hash, email, activo)
VALUES (
    'dra.sandra',
    'pbkdf2:sha256:1000000$vSzq9gOWBYVZY807$0ae2e5589983ab4cf70403d41778d96c66109d343028edc60f54bd0f4df89a76',
    'sandra@doctora.com',
    1
);


-- =============================================================================
-- SECCIÓN 5: ÍNDICES ADICIONALES
-- Índices compuestos para las consultas del ReportBuilder con múltiples filtros
-- =============================================================================

-- Índice compuesto para filtrado por genero + estrato (filtro más común)
CREATE INDEX IF NOT EXISTS idx_genero_estrato
    ON pacientes (genero, estrato);

-- Índice compuesto para filtrado por profesion + fecha (reportes por carrera en período)
CREATE INDEX IF NOT EXISTS idx_profesion_fecha
    ON pacientes (profesion, fecha_registro);

-- Índice para búsquedas de citas en un rango de fechas con estado
CREATE INDEX IF NOT EXISTS idx_citas_fecha_estado
    ON citas (fecha_cita, estado);


-- =============================================================================
-- SECCIÓN 6: MIGRACIÓN — si la tabla ya existe sin facultad/semestre
-- Ejecutar solo si la tabla fue creada antes con la columna 'carrera'
-- =============================================================================

-- Agrega facultad y semestre si no existen (idempotente)
ALTER TABLE pacientes
    ADD COLUMN IF NOT EXISTS facultad  VARCHAR(255) NULL AFTER profesion,
    ADD COLUMN IF NOT EXISTS semestre  TINYINT UNSIGNED NULL AFTER facultad;

-- Si existía la columna 'carrera', renombrarla a 'profesion' no aplica —
-- 'carrera' simplemente se elimina ya que el modelo no la usa:
-- ALTER TABLE pacientes DROP COLUMN IF EXISTS carrera;


-- =============================================================================
-- SECCIÓN 7: MIGRACIÓN — Columnas de pago ePayco en citas
-- =============================================================================

ALTER TABLE citas
    ADD COLUMN IF NOT EXISTS monto        INT          NULL COMMENT 'Monto en COP',
    ADD COLUMN IF NOT EXISTS epayco_ref   VARCHAR(255) NULL COMMENT 'Referencia de transacción ePayco',
    ADD COLUMN IF NOT EXISTS metodo_pago  VARCHAR(100) NULL COMMENT 'tarjeta, PSE, Nequi, etc.',
    ADD COLUMN IF NOT EXISTS estado_pago  VARCHAR(50)  NOT NULL DEFAULT 'pendiente' COMMENT 'pendiente, aprobado, rechazado, fallido, expirado';

CREATE INDEX IF NOT EXISTS idx_citas_estado_pago ON citas (estado_pago);


-- =============================================================================
-- FIN DEL SCRIPT
-- =============================================================================
