import { Document, Font, Image, Page, Text, View } from "@react-pdf/renderer";
import { redactarConstancia } from "../../application/redaccionDeConstancia";
import { estilos } from "./estilosDeHojaOficial";
import type { PropsDePlantilla } from "./tipos";

/**
 * La hoja oficial de los cinco tipos (S3 de `constancias-tipos`): membrete
 * con escudo y folio, asunto, titulo, «A quien corresponda», el texto del
 * tipo, «Atentamente», firma con el lugar del sello y el pie de verificacion.
 *
 * El texto no se escribe aca: sale de `redactarConstancia`, el mismo que usa
 * la hoja de la pantalla (S6).
 *
 * **El formato no esta validado con el piloto**, igual que el de
 * `vecindad-v1`: la ronda con una constancia real del municipio sigue
 * pendiente (ROADMAP, Fase 2).
 */
// react-pdf parte palabras con reglas del ingles («docu-mento»): en un
// documento oficial en español es preferible no partir ninguna.
Font.registerHyphenationCallback((palabra) => [palabra]);

function Marcas({ cancelada, reimpresion }: PropsDePlantilla) {
  if (cancelada) {
    return (
      <>
        <View style={estilos.bandaDeCancelada} fixed>
          <Text style={estilos.textoDeBanda}>
            CANCELADA - ESTE DOCUMENTO NO TIENE VALIDEZ
          </Text>
        </View>
        <Text style={estilos.marcaDeCancelada} fixed>
          CANCELADA
        </Text>
      </>
    );
  }
  if (reimpresion) {
    return (
      <Text style={estilos.marcaDeReimpresion} fixed>
        REIMPRESIÓN
      </Text>
    );
  }
  return null;
}

function Membrete({
  municipio,
  folio,
  institucion,
}: PropsDePlantilla & { institucion: string }) {
  return (
    <View>
      <View style={estilos.membrete}>
        {municipio.escudo ? (
          <Image
            style={estilos.escudo}
            src={{ data: municipio.escudo, format: "png" }}
          />
        ) : null}
        <View style={estilos.institucion}>
          <Text style={estilos.ayuntamiento}>{institucion.toUpperCase()}</Text>
          <Text style={estilos.estado}>Estado de Yucatán</Text>
        </View>
        <View style={estilos.cajaDeFolio}>
          <Text style={estilos.etiquetaDeFolio}>FOLIO</Text>
          <Text style={estilos.folio}>{folio}</Text>
        </View>
      </View>
      <View style={estilos.reglaGruesa} />
      <View style={estilos.reglaFina} />
    </View>
  );
}

function PieDeVerificacion({ qrDataUrl, urlDeValidacion }: PropsDePlantilla) {
  return (
    <View style={estilos.pie} fixed>
      <Image style={estilos.qr} src={qrDataUrl} />
      <View style={estilos.verificacion}>
        <Text style={estilos.verificacionTitulo}>Documento verificable</Text>
        <Text style={estilos.verificacionTexto}>
          Escanee el código o visite la dirección para confirmar que este
          documento es auténtico y sigue vigente.
        </Text>
        <Text style={estilos.url}>{urlDeValidacion}</Text>
      </View>
    </View>
  );
}

export function HojaOficial(props: PropsDePlantilla) {
  const { datos } = props;
  const redaccion = redactarConstancia({
    tipo: props.tipo,
    datos,
    municipio: props.municipio.nombre,
    expedidaEn: props.expedidaEn,
  });

  return (
    <Document title={`${redaccion.titulo} ${props.folio}`}>
      <Page size="LETTER" style={estilos.pagina}>
        <Marcas {...props} />
        <Membrete {...props} institucion={redaccion.institucion} />

        <Text style={estilos.asunto}>
          <Text style={estilos.asuntoNegrita}>ASUNTO: </Text>
          {redaccion.titulo}
        </Text>
        <Text style={estilos.titulo}>{redaccion.titulo.toUpperCase()}</Text>
        <Text style={estilos.destinatario}>A QUIEN CORRESPONDA:</Text>

        {redaccion.parrafos.map((parrafo, indice) => (
          // Los parrafos son fijos por tipo: el indice es su identidad.
          // biome-ignore lint/suspicious/noArrayIndexKey: orden fijo
          <Text key={indice} style={estilos.parrafo}>
            {parrafo.map((fragmento, posicion) =>
              fragmento.resalte ? (
                // biome-ignore lint/suspicious/noArrayIndexKey: orden fijo
                <Text key={posicion} style={estilos.resalte}>
                  {fragmento.texto}
                </Text>
              ) : (
                fragmento.texto
              ),
            )}
          </Text>
        ))}

        <Text style={estilos.atentamente}>ATENTAMENTE</Text>
        <View style={estilos.firmaYSello} wrap={false}>
          <View style={estilos.firma}>
            <View style={estilos.lineaDeFirma} />
            <Text style={estilos.firmante}>{datos.firmante.nombre}</Text>
            <Text style={estilos.cargo}>{datos.firmante.cargo}</Text>
          </View>
          <View style={estilos.sello}>
            <Text style={estilos.textoDeSello}>SELLO</Text>
          </View>
        </View>

        {datos.leyendaDePie ? (
          <Text style={estilos.leyenda}>{datos.leyendaDePie}</Text>
        ) : null}

        <PieDeVerificacion {...props} />
      </Page>
    </Document>
  );
}
