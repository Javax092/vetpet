import { PageShell } from "@/components/app/page-shell";
import { ConfigSection } from "@/components/settings/config-section";

export default function SecurityPage() {
  return (
    <PageShell title="Seguranca e auditoria" subtitle="Protecao de APIs, roles, webhook, validacoes e trilha de eventos sensiveis.">
      <ConfigSection
        eyebrow="Controles"
        title="Camadas de protecao"
        detail="Fundacoes para um SaaS veterinario pronto para producao."
        fields={[
          {
            label: "Middleware por role",
            value: "ADMIN, ATTENDANT e PROFESSIONAL",
            helper: "Rotas protegidas por papel de acesso.",
            status: { label: "Ativo", tone: "healthy" }
          },
          {
            label: "Rate limit",
            value: "Janela por IP e rota sensivel",
            helper: "Reduz abuso em auth e endpoints expostos.",
            status: { label: "Ativo", tone: "healthy" }
          },
          {
            label: "Webhook assinatura",
            value: "HMAC exigido para eventos do WhatsApp",
            helper: "Evita ingestao de payload sem validacao.",
            status: { label: "Ativo", tone: "healthy" }
          },
          {
            label: "Auditoria",
            value: "Logs estruturados de auth, IA e automacoes",
            helper: "Base pronta para rastreabilidade de eventos sensiveis.",
            status: { label: "Ativo", tone: "healthy" }
          }
        ]}
      />
    </PageShell>
  );
}
