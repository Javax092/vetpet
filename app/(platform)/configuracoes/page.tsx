import { PageShell } from "@/components/app/page-shell";
import { ConfigSection } from "@/components/settings/config-section";
import { SectionHeader } from "@/components/ui/section-header";
import { requireRole } from "@/server/auth/guards";
import { requireBusiness } from "@/server/auth/session";
import { getSystemHealth } from "@/server/data/system-health";

export default async function SettingsPage() {
  await requireRole(["ADMIN"]);
  const business = await requireBusiness();
  const health = await getSystemHealth(business.id);

  return (
    <PageShell title="Configuracoes" subtitle="Governanca de integracoes, automacoes e infraestrutura sem status falso de servico.">
      <SectionHeader
        eyebrow="Sistema"
        title="Saude real das integracoes"
        detail="Os estados abaixo mostram quando automações, canais e integrações estão prontos para uso."
      />

      <ConfigSection
        eyebrow="Integracoes"
        title="Credenciais e conectividade"
        detail="Camada operacional pronta para ambiente multiempresa, mas sem mascarar indisponibilidade."
        fields={[
          {
            label: "WhatsApp Cloud API",
            value: health.whatsapp.value,
            helper: health.whatsapp.configured ? "Conexão pronta para atendimento e mensagens." : "Configure para ativar.",
            status: { label: health.whatsapp.label, tone: health.whatsapp.configured ? "healthy" : "unconfigured" }
          },
          {
            label: "OpenAI",
            value: health.openai.value,
            helper: health.openai.configured ? "Modelo definido para IA operacional." : "Configure para ativar.",
            status: { label: health.openai.label, tone: health.openai.configured ? "healthy" : "unconfigured" }
          },
          {
            label: "Motor de automações",
            value: health.redis.value,
            helper: health.redis.online ? "Conexão saudável para WhatsApp, IA e lembretes." : health.redis.configured ? "Filas automáticas indisponíveis." : "Configure o Redis para ativar.",
            status: { label: health.redis.label, tone: health.redis.online ? "healthy" : health.redis.configured ? "offline" : "unconfigured" }
          },
          {
            label: "Webhook Verify Token",
            value: health.webhook.value,
            helper: health.webhook.configured ? "Pronto para verificacao da Meta." : "Defina o token para validar o webhook.",
            status: { label: health.webhook.label, tone: health.webhook.configured ? "healthy" : "unconfigured" }
          }
        ]}
      />

      <ConfigSection
        eyebrow="Automacoes"
        title="Lembretes e cadencia operacional"
        detail="Automacoes dependem de configuracao real e saude da infraestrutura."
        fields={[
          {
            label: "Lembrete 24h",
            value: health.redis.online && health.whatsapp.configured ? "Pronto para disparar consultas, vacinas e cirurgias" : "Recursos automáticos indisponíveis",
            helper: health.redis.online && health.whatsapp.configured ? "Conexão saudável." : "Configure WhatsApp e Redis para ativar.",
            status: { label: health.redis.online && health.whatsapp.configured ? "Conexão saudável" : "Pausado", tone: health.redis.online && health.whatsapp.configured ? "healthy" : "offline" }
          },
          {
            label: "Lembrete 1h",
            value: health.redis.online && health.whatsapp.configured ? "Pronto para servicos presenciais" : "Aguardando configuração",
            helper: health.redis.online && health.whatsapp.configured ? "Automação operacional ativa." : "WhatsApp ou automações indisponíveis.",
            status: { label: health.redis.online && health.whatsapp.configured ? "Conexão saudável" : "Pausado", tone: health.redis.online && health.whatsapp.configured ? "healthy" : "offline" }
          },
          {
            label: "Pos-consulta",
            value: health.whatsapp.configured ? "Pode ser ativado com template e jornada de retorno" : "WhatsApp nao configurado",
            helper: health.whatsapp.configured ? "Configure templates para ativar." : "Configure para ativar.",
            status: { label: health.whatsapp.configured ? "Configuravel" : "Nao configurado", tone: health.whatsapp.configured ? "info" : "unconfigured" }
          },
          {
            label: "Base principal",
            value: health.database.value,
            helper: health.database.online ? "Banco pronto para cadastros, agenda e autenticação." : "Verifique conexão com o banco.",
            status: { label: health.database.label, tone: health.database.online ? "healthy" : "offline" }
          }
        ]}
      />
    </PageShell>
  );
}
