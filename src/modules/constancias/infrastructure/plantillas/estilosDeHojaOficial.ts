import { StyleSheet } from "@react-pdf/renderer";

/**
 * Hoja carta en blanco y negro para impresora de oficina (design.md de
 * `constancias-oficios`, seccion 6). Las negritas van por familia
 * (`Helvetica-Bold`, `Times-Bold`) y no por `fontWeight`: con las fuentes
 * estandar de PDF, react-pdf no tiene otro archivo que elegir para el peso y
 * la hoja `vecindad-v1` salia sin negritas por eso.
 */
const TINTA = "#111111";
const GRIS = "#555555";
const GRIS_CLARO = "#9a9a9a";

export const MARGEN = 60;

export const estilos = StyleSheet.create({
  pagina: {
    fontFamily: "Times-Roman",
    fontSize: 12,
    color: TINTA,
    paddingTop: 44,
    paddingBottom: 120,
    paddingHorizontal: MARGEN,
  },
  membrete: { flexDirection: "row", alignItems: "center", gap: 14 },
  escudo: { width: 64, height: 64, objectFit: "contain" },
  institucion: { flexGrow: 1 },
  ayuntamiento: {
    fontFamily: "Helvetica-Bold",
    fontSize: 14,
    letterSpacing: 0.6,
  },
  estado: { fontFamily: "Helvetica", fontSize: 10, color: GRIS, marginTop: 3 },
  cajaDeFolio: {
    borderWidth: 1,
    borderColor: TINTA,
    paddingVertical: 5,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  etiquetaDeFolio: {
    fontFamily: "Helvetica",
    fontSize: 7,
    letterSpacing: 1.2,
    color: GRIS,
  },
  folio: { fontFamily: "Courier-Bold", fontSize: 11, marginTop: 2 },
  reglaGruesa: { height: 2, backgroundColor: TINTA, marginTop: 14 },
  reglaFina: { height: 0.6, backgroundColor: TINTA, marginTop: 2 },
  asunto: {
    fontFamily: "Helvetica",
    fontSize: 10,
    textAlign: "right",
    marginTop: 18,
  },
  asuntoNegrita: { fontFamily: "Helvetica-Bold" },
  titulo: {
    fontFamily: "Helvetica-Bold",
    fontSize: 17,
    letterSpacing: 1.5,
    textAlign: "center",
    marginTop: 28,
  },
  destinatario: { fontFamily: "Times-Bold", marginTop: 30, marginBottom: 16 },
  parrafo: { lineHeight: 1.5, marginBottom: 12, textAlign: "justify" },
  resalte: { fontFamily: "Times-Bold" },
  atentamente: {
    fontFamily: "Times-Bold",
    textAlign: "center",
    letterSpacing: 3,
    marginTop: 26,
  },
  firmaYSello: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
    marginTop: 54,
  },
  firma: { width: 250, alignItems: "center" },
  lineaDeFirma: {
    borderTopWidth: 0.8,
    borderTopColor: TINTA,
    width: 250,
    marginBottom: 5,
  },
  firmante: { fontFamily: "Times-Bold" },
  cargo: { fontSize: 11, color: GRIS, marginTop: 2 },
  sello: {
    position: "absolute",
    right: 0,
    bottom: -6,
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 0.8,
    borderStyle: "dashed",
    borderColor: GRIS_CLARO,
    alignItems: "center",
    justifyContent: "center",
  },
  textoDeSello: { fontFamily: "Helvetica", fontSize: 7, color: GRIS_CLARO },
  leyenda: {
    fontFamily: "Times-Italic",
    fontSize: 10,
    color: GRIS,
    textAlign: "center",
    marginTop: 26,
  },
  pie: {
    position: "absolute",
    bottom: 36,
    left: MARGEN,
    right: MARGEN,
    borderTopWidth: 0.6,
    borderTopColor: TINTA,
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  qr: { width: 62, height: 62 },
  verificacion: { flex: 1, fontFamily: "Helvetica", fontSize: 8 },
  verificacionTitulo: { fontFamily: "Helvetica-Bold", fontSize: 9 },
  verificacionTexto: { color: GRIS, marginTop: 2 },
  url: { fontFamily: "Courier", fontSize: 8, marginTop: 3 },
  marcaDeReimpresion: {
    position: "absolute",
    top: "44%",
    left: "16%",
    fontFamily: "Helvetica-Bold",
    fontSize: 62,
    color: "#e2e2e2",
    transform: "rotate(-30deg)",
  },
  marcaDeCancelada: {
    position: "absolute",
    top: "42%",
    left: "12%",
    fontFamily: "Helvetica-Bold",
    fontSize: 84,
    color: "#9a9a9a",
    transform: "rotate(-30deg)",
  },
  bandaDeCancelada: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingVertical: 8,
    backgroundColor: TINTA,
  },
  textoDeBanda: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    color: "#ffffff",
    textAlign: "center",
  },
});
