import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Política de privacidad — JobSherpa',
};

export default function PrivacidadPage() {
  return (
    <div className="page">
      <p className="kicker">Legal</p>
      <h1 className="page-title">Política de privacidad</h1>
      <p className="page-lead">Simple y sin letra chica: qué guardamos, para qué, y qué no hacemos nunca.</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, fontSize: 15, lineHeight: 1.65, color: '#4f4d47' }}>
        <section>
          <h3 className="display" style={{ fontSize: 19, margin: '0 0 8px' }}>
            Qué recopilamos
          </h3>
          <p style={{ margin: 0 }}>
            Solo lo necesario para el matching y la prep de entrevista: tu stack y skills, seniority, modalidad de
            trabajo y, si querés, tu usuario de GitHub o el texto de tu CV. Usamos un identificador anónimo — no te
            pedimos registro ni email para probar el producto.
          </p>
        </section>
        <section>
          <h3 className="display" style={{ fontSize: 19, margin: '0 0 8px' }}>
            Tu API key de IA
          </h3>
          <p style={{ margin: 0 }}>
            Si cargás tu propia API key (BYOK), se guarda encriptada con AES-256-GCM y nunca vuelve a mostrarse ni se
            expone al navegador. Se usa exclusivamente para generar tu prep de entrevista.
          </p>
        </section>
        <section>
          <h3 className="display" style={{ fontSize: 19, margin: '0 0 8px' }}>
            GitHub y retos técnicos
          </h3>
          <p style={{ margin: 0 }}>
            De GitHub leemos únicamente datos públicos (repos, lenguajes, actividad) — jamás pedimos acceso a repos
            privados. El código que envías en un reto técnico se usa solo para calificar ese intento: no se comparte
            con terceros ni se usa para entrenar modelos.
          </p>
        </section>
        <section>
          <h3 className="display" style={{ fontSize: 19, margin: '0 0 8px' }}>
            Métricas
          </h3>
          <p style={{ margin: 0 }}>
            Medimos uso agregado del producto (retención, qué módulos se usan) con identificadores anónimos. Los
            reportes nunca incluyen nombres, emails ni datos que te identifiquen.
          </p>
        </section>
        <section>
          <h3 className="display" style={{ fontSize: 19, margin: '0 0 8px' }}>
            Lo que no hacemos nunca
          </h3>
          <p style={{ margin: 0 }}>
            No vendemos ni compartimos tus datos con terceros — ni siquiera anonimizados — sin tu consentimiento
            explícito. Sabemos que buscar trabajo es un momento sensible, y tratamos tus datos con ese cuidado.
          </p>
        </section>
        <section>
          <h3 className="display" style={{ fontSize: 19, margin: '0 0 8px' }}>
            Borrar todo
          </h3>
          <p style={{ margin: 0 }}>
            Desde tu perfil podés eliminar tu cuenta y todos los datos asociados en cualquier momento — borrado real,
            no desactivación.
          </p>
        </section>
      </div>
    </div>
  );
}
