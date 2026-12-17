-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMIN', 'CLIENTE');

-- CreateEnum
CREATE TYPE "TipoEvento" AS ENUM ('BODA', 'XV_ANOS', 'CUMPLEANOS', 'BAUTIZO', 'PRIMERA_COMUNION', 'BABY_SHOWER', 'OTRO');

-- CreateEnum
CREATE TYPE "TipografiaTitulos" AS ENUM ('PLAYFAIR_DISPLAY', 'GREAT_VIBES', 'DANCING_SCRIPT', 'CORMORANT_GARAMOND', 'LORA');

-- CreateEnum
CREATE TYPE "TipoPortada" AS ENUM ('IMAGEN', 'VIDEO', 'CARRUSEL');

-- CreateEnum
CREATE TYPE "VisibilidadComentarios" AS ENUM ('PUBLICOS', 'PRIVADOS');

-- CreateEnum
CREATE TYPE "ModoActivacion" AS ENUM ('AUTOMATICO', 'ACTIVA_MANUAL', 'INACTIVA_MANUAL');

-- CreateEnum
CREATE TYPE "UsoArchivo" AS ENUM ('PORTADA', 'CARRUSEL', 'GALERIA', 'MUSICA', 'TRABAJO', 'HERO_IMAGEN', 'HERO_VIDEO');

-- CreateEnum
CREATE TYPE "TipoArchivo" AS ENUM ('IMAGEN', 'VIDEO', 'AUDIO');

-- CreateEnum
CREATE TYPE "EstadoComentario" AS ENUM ('PENDIENTE', 'APROBADO', 'OCULTO');

-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('EFECTIVO', 'TRANSFERENCIA', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoResena" AS ENUM ('PENDIENTE', 'PUBLICADA', 'OCULTA');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "usuario" VARCHAR(40) NOT NULL,
    "hashContrasena" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sesion" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "hashToken" TEXT NOT NULL,
    "expiraEn" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "nombreCompleto" VARCHAR(120) NOT NULL,
    "telefono" VARCHAR(10) NOT NULL,
    "correo" VARCHAR(254),
    "notas" VARCHAR(1000),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invitacion" (
    "id" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "tipoEvento" "TipoEvento" NOT NULL,
    "festejados" VARCHAR(120) NOT NULL,
    "frase" VARCHAR(300),
    "fechaEvento" TIMESTAMP(3) NOT NULL,
    "fechaLimiteConfirmacion" TIMESTAMP(3) NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "colorPrincipal" VARCHAR(7) NOT NULL,
    "colorSecundario" VARCHAR(7) NOT NULL,
    "tipografiaTitulos" "TipografiaTitulos" NOT NULL DEFAULT 'PLAYFAIR_DISPLAY',
    "tipoPortada" "TipoPortada" NOT NULL,
    "musicaArchivoId" TEXT,
    "secCuentaRegresiva" BOOLEAN NOT NULL DEFAULT true,
    "secEvento" BOOLEAN NOT NULL DEFAULT true,
    "secCeremonia" BOOLEAN NOT NULL DEFAULT false,
    "secItinerario" BOOLEAN NOT NULL DEFAULT false,
    "secGaleria" BOOLEAN NOT NULL DEFAULT false,
    "secRegalos" BOOLEAN NOT NULL DEFAULT false,
    "secVestimenta" BOOLEAN NOT NULL DEFAULT false,
    "secConfirmacion" BOOLEAN NOT NULL DEFAULT true,
    "secComentarios" BOOLEAN NOT NULL DEFAULT true,
    "eventoLugar" VARCHAR(200),
    "eventoDireccion" VARCHAR(300),
    "eventoMapsUrl" VARCHAR(2000),
    "ceremoniaLugar" VARCHAR(200),
    "ceremoniaDireccion" VARCHAR(300),
    "ceremoniaMapsUrl" VARCHAR(2000),
    "ceremoniaFechaHora" TIMESTAMP(3),
    "codigoVestimenta" VARCHAR(300),
    "datosTransferencia" VARCHAR(1000),
    "visibilidadComentarios" "VisibilidadComentarios" NOT NULL DEFAULT 'PUBLICOS',
    "modoActivacion" "ModoActivacion" NOT NULL DEFAULT 'AUTOMATICO',
    "desactivacionAutomaticaEn" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invitacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MomentoItinerario" (
    "id" TEXT NOT NULL,
    "invitacionId" TEXT NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "fechaHora" TIMESTAMP(3) NOT NULL,
    "ordenCaptura" INTEGER NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MomentoItinerario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegaloLink" (
    "id" TEXT NOT NULL,
    "invitacionId" TEXT NOT NULL,
    "tienda" VARCHAR(60) NOT NULL,
    "url" VARCHAR(2000) NOT NULL,
    "orden" INTEGER NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegaloLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invitado" (
    "id" TEXT NOT NULL,
    "invitacionId" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "nombreNormalizado" VARCHAR(120) NOT NULL,
    "pases" INTEGER NOT NULL,
    "telefono" VARCHAR(10),
    "notas" VARCHAR(500),
    "token" VARCHAR(16) NOT NULL,
    "enviado" BOOLEAN NOT NULL DEFAULT false,
    "ultimoEnvioEn" TIMESTAMP(3),
    "numeroEnvios" INTEGER NOT NULL DEFAULT 0,
    "vistasTotales" INTEGER NOT NULL DEFAULT 0,
    "ultimaVistaEn" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Invitado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Confirmacion" (
    "id" TEXT NOT NULL,
    "invitadoId" TEXT NOT NULL,
    "asiste" BOOLEAN NOT NULL,
    "pasesConfirmados" INTEGER NOT NULL,
    "modificadoEn" TIMESTAMP(3) NOT NULL,
    "comentario" VARCHAR(300),
    "estadoComentario" "EstadoComentario",
    "comentarioModificadoEn" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Confirmacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vista" (
    "id" TEXT NOT NULL,
    "invitadoId" TEXT NOT NULL,
    "visitanteId" VARCHAR(64) NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vista_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Venta" (
    "id" TEXT NOT NULL,
    "invitacionId" TEXT NOT NULL,
    "precioCentavos" INTEGER NOT NULL,
    "fechaVenta" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Venta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pago" (
    "id" TEXT NOT NULL,
    "ventaId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "montoCentavos" INTEGER NOT NULL,
    "metodo" "MetodoPago" NOT NULL,
    "nota" VARCHAR(300),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resena" (
    "id" TEXT NOT NULL,
    "invitacionId" TEXT NOT NULL,
    "calificacion" INTEGER NOT NULL,
    "texto" VARCHAR(1000) NOT NULL,
    "estado" "EstadoResena" NOT NULL DEFAULT 'PENDIENTE',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resena_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Archivo" (
    "id" TEXT NOT NULL,
    "invitacionId" TEXT,
    "uso" "UsoArchivo" NOT NULL,
    "tipo" "TipoArchivo" NOT NULL,
    "publicId" TEXT NOT NULL,
    "urlSegura" VARCHAR(2000) NOT NULL,
    "formato" VARCHAR(20) NOT NULL,
    "bytes" INTEGER NOT NULL,
    "ancho" INTEGER,
    "alto" INTEGER,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Archivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ajustes" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "precioBaseCentavos" INTEGER NOT NULL,
    "heroImagenId" TEXT,
    "heroVideoId" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ajustes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrabajoRealizado" (
    "id" TEXT NOT NULL,
    "imagenId" TEXT NOT NULL,
    "titulo" VARCHAR(80) NOT NULL,
    "tipoEvento" "TipoEvento" NOT NULL,
    "url" VARCHAR(2000),
    "orden" INTEGER NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrabajoRealizado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MensajeContacto" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "telefono" VARCHAR(10) NOT NULL,
    "correo" VARCHAR(254),
    "tipoEvento" "TipoEvento" NOT NULL,
    "mensaje" VARCHAR(1000) NOT NULL,
    "atendido" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MensajeContacto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LimiteEnvio" (
    "id" TEXT NOT NULL,
    "clave" TEXT NOT NULL,
    "ventanaInicio" TIMESTAMP(3) NOT NULL,
    "conteo" INTEGER NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LimiteEnvio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_usuario_key" ON "Usuario"("usuario");

-- CreateIndex
CREATE UNIQUE INDEX "Sesion_hashToken_key" ON "Sesion"("hashToken");

-- CreateIndex
CREATE INDEX "Sesion_usuarioId_idx" ON "Sesion"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_usuarioId_key" ON "Cliente"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Invitacion_slug_key" ON "Invitacion"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Invitacion_musicaArchivoId_key" ON "Invitacion"("musicaArchivoId");

-- CreateIndex
CREATE INDEX "Invitacion_clienteId_idx" ON "Invitacion"("clienteId");

-- CreateIndex
CREATE INDEX "MomentoItinerario_invitacionId_fechaHora_ordenCaptura_idx" ON "MomentoItinerario"("invitacionId", "fechaHora", "ordenCaptura");

-- CreateIndex
CREATE INDEX "RegaloLink_invitacionId_orden_idx" ON "RegaloLink"("invitacionId", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "Invitado_token_key" ON "Invitado"("token");

-- CreateIndex
CREATE INDEX "Invitado_invitacionId_nombreNormalizado_idx" ON "Invitado"("invitacionId", "nombreNormalizado");

-- CreateIndex
CREATE UNIQUE INDEX "Confirmacion_invitadoId_key" ON "Confirmacion"("invitadoId");

-- CreateIndex
CREATE INDEX "Vista_invitadoId_visitanteId_fecha_idx" ON "Vista"("invitadoId", "visitanteId", "fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Venta_invitacionId_key" ON "Venta"("invitacionId");

-- CreateIndex
CREATE INDEX "Venta_fechaVenta_idx" ON "Venta"("fechaVenta");

-- CreateIndex
CREATE INDEX "Pago_ventaId_idx" ON "Pago"("ventaId");

-- CreateIndex
CREATE INDEX "Pago_fecha_idx" ON "Pago"("fecha");

-- CreateIndex
CREATE UNIQUE INDEX "Resena_invitacionId_key" ON "Resena"("invitacionId");

-- CreateIndex
CREATE UNIQUE INDEX "Archivo_publicId_key" ON "Archivo"("publicId");

-- CreateIndex
CREATE INDEX "Archivo_invitacionId_uso_orden_idx" ON "Archivo"("invitacionId", "uso", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "Ajustes_heroImagenId_key" ON "Ajustes"("heroImagenId");

-- CreateIndex
CREATE UNIQUE INDEX "Ajustes_heroVideoId_key" ON "Ajustes"("heroVideoId");

-- CreateIndex
CREATE UNIQUE INDEX "TrabajoRealizado_imagenId_key" ON "TrabajoRealizado"("imagenId");

-- CreateIndex
CREATE UNIQUE INDEX "LimiteEnvio_clave_key" ON "LimiteEnvio"("clave");

-- AddForeignKey
ALTER TABLE "Sesion" ADD CONSTRAINT "Sesion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitacion" ADD CONSTRAINT "Invitacion_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitacion" ADD CONSTRAINT "Invitacion_musicaArchivoId_fkey" FOREIGN KEY ("musicaArchivoId") REFERENCES "Archivo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MomentoItinerario" ADD CONSTRAINT "MomentoItinerario_invitacionId_fkey" FOREIGN KEY ("invitacionId") REFERENCES "Invitacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegaloLink" ADD CONSTRAINT "RegaloLink_invitacionId_fkey" FOREIGN KEY ("invitacionId") REFERENCES "Invitacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitado" ADD CONSTRAINT "Invitado_invitacionId_fkey" FOREIGN KEY ("invitacionId") REFERENCES "Invitacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Confirmacion" ADD CONSTRAINT "Confirmacion_invitadoId_fkey" FOREIGN KEY ("invitadoId") REFERENCES "Invitado"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vista" ADD CONSTRAINT "Vista_invitadoId_fkey" FOREIGN KEY ("invitadoId") REFERENCES "Invitado"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_invitacionId_fkey" FOREIGN KEY ("invitacionId") REFERENCES "Invitacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_ventaId_fkey" FOREIGN KEY ("ventaId") REFERENCES "Venta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resena" ADD CONSTRAINT "Resena_invitacionId_fkey" FOREIGN KEY ("invitacionId") REFERENCES "Invitacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Archivo" ADD CONSTRAINT "Archivo_invitacionId_fkey" FOREIGN KEY ("invitacionId") REFERENCES "Invitacion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ajustes" ADD CONSTRAINT "Ajustes_heroImagenId_fkey" FOREIGN KEY ("heroImagenId") REFERENCES "Archivo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ajustes" ADD CONSTRAINT "Ajustes_heroVideoId_fkey" FOREIGN KEY ("heroVideoId") REFERENCES "Archivo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrabajoRealizado" ADD CONSTRAINT "TrabajoRealizado_imagenId_fkey" FOREIGN KEY ("imagenId") REFERENCES "Archivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
