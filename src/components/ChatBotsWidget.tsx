import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ChefHat,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  Truck,
  X,
  ArrowUpRight,
  MessageCircle,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/menu';
import { track } from '../lib/pixel';
import { Language } from '../i18n/translations';

export type ChatBotId = 'menu' | 'banquet' | 'order';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface BotDefinition {
  id: ChatBotId;
  shortLabel: Record<Language, string>;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  welcome: Record<Language, string>;
  quickPrompts: Record<Language, string[]>;
}

const BOTS: BotDefinition[] = [
  {
    id: 'menu',
    shortLabel: { ru: 'Меню', ky: 'Меню' },
    title: { ru: 'Консультант по меню', ky: 'Меню кеңешчиси' },
    subtitle: {
      ru: 'Салаты по 1 кг, закуски, боорсок и чаи',
      ky: '1 кг салаттар, закускалар, боорсок жана чайлар',
    },
    welcome: {
      ru: 'Здравствуйте! Я помогу выбрать салаты по 1 кг, закуски и торты-салаты, боорсок, сеты или фруктовые чаи, а также подскажу цены и состав DAAM HOUSE.',
      ky: 'Саламатсызбы! 1 кг салаттарды, закускаларды жана торт-салаттарды, боорсокту, сеттерди же жемиш чайларын тандоого жардам берем, курамын жана DAAM HOUSE бааларын айтып берем.',
    },
    quickPrompts: {
      ru: [
        'Какие салаты есть по 1 кг и сколько стоят?',
        'Посоветуй 3 салата без майонеза',
        'Какие есть закуски, сеты и чаи к столу?',
      ],
      ky: [
        '1 кг кандай салаттар бар жана баалары канча?',
        'Майонезсиз 3 салат сунуштачы',
        'Дасторконго кандай закускалар, сеттер жана чайлар бар?',
      ],
    },
  },
  {
    id: 'banquet',
    shortLabel: { ru: 'Стол', ky: 'Дасторкон' },
    title: { ru: 'Подбор праздничного стола', ky: 'Майрамдык дасторкон' },
    subtitle: {
      ru: 'Поможем собрать стол под число гостей',
      ky: 'Коноктордун санына жараша дасторкон',
    },
    welcome: {
      ru: 'Подскажу, какие блюда и сколько взять под ваше количество гостей и какие салаты лучше сочетать.',
      ky: 'Конокторуңуздун санына жараша кайсы тамактарды канча алуу керектигин жана кайсы салаттар жакшы айкалышарын сунуштайм.',
    },
    quickPrompts: {
      ru: [
        'Помоги собрать стол на 8–10 гостей',
        'За сколько часов нужно делать предзаказ?',
        'Сколько салатов взять на 5 человек?',
      ],
      ky: [
        '8–10 конокко дасторкон тандоого жардам бер',
        'Алдын ала буюртманы канча саат мурун берүү керек?',
        '5 кишиге канча салат алуу керек?',
      ],
    },
  },
  {
    id: 'order',
    shortLabel: { ru: 'Доставка', ky: 'Буюртма' },
    title: { ru: 'Заказ, упаковка и подача', ky: 'Буюртма жана таңгак' },
    subtitle: {
      ru: 'Контейнеры, соусы отдельно, график работы',
      ky: 'Контейнерлер, соустар өзүнчө, иштөө убактысы',
    },
    welcome: {
      ru: 'Расскажу, как упакованы салаты и соусы со специями, как оформить заказ в Бишкеке и когда мы принимаем заявки.',
      ky: 'Салаттар, соустар жана татымалдар кантип таңгакталарын, Бишкекте буюртма берүү тартибин жана иштөө убактысын түшүндүрүп берем.',
    },
    quickPrompts: {
      ru: [
        'Как упакованы соусы, масло и специи?',
        'В какие часы вы принимаете заказы?',
        'Как быстро оформить заказ в WhatsApp?',
      ],
      ky: [
        'Соустар, май жана татымалдар кантип таңгакталат?',
        'Кайсы сааттарда буюртма кабыл аласыздар?',
        'WhatsApp аркылуу кантип тез буюртма берем?',
      ],
    },
  },
];

const UI_COPY: Record<
  Language,
  {
    launcherLabel: string;
    panelTitle: string;
    closeAria: string;
    placeholder: string;
    sendAria: string;
    thinking: string;
    toFormBtn: string;
    toWhatsappBtn: string;
    retryBtn: string;
    networkError: string;
    chatSummaryPrefix: string;
  }
> = {
  ru: {
    launcherLabel: 'Чат-боты',
    panelTitle: 'Помощники DAAM HOUSE',
    closeAria: 'Закрыть чат',
    placeholder: 'Напишите вопрос…',
    sendAria: 'Отправить сообщение',
    thinking: 'Печатает ответ…',
    toFormBtn: 'Перенести в заявку',
    toWhatsappBtn: 'В WhatsApp',
    retryBtn: 'Повторить',
    networkError: 'Не удалось получить ответ. Попробуйте ещё раз или напишите нам в WhatsApp.',
    chatSummaryPrefix: 'Здравствуйте! Пишу после консультации в чате DAAM HOUSE:',
  },
  ky: {
    launcherLabel: 'Чат-боттор',
    panelTitle: 'DAAM HOUSE жардамчылары',
    closeAria: 'Чатты жабуу',
    placeholder: 'Сурооңузду жазыңыз…',
    sendAria: 'Билдирүү жөнөтүү',
    thinking: 'Жооп даярдалууда…',
    toFormBtn: 'Өтүнмөгө өткөрүү',
    toWhatsappBtn: 'WhatsApp’ка',
    retryBtn: 'Кайталоо',
    networkError: 'Жооп алуу мүмкүн болгон жок. Кайра аракет кылыңыз же WhatsApp’ка жазыңыз.',
    chatSummaryPrefix: 'Саламатсызбы! DAAM HOUSE чатындагы кеңештен кийин жазып жатам:',
  },
};

function cleanPlainReply(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^#{1,4}\s+/gm, '')
    .replace(/^\*\s+/gm, '• ')
    .trim();
}

interface ChatBotsWidgetProps {
  lang: Language;
  hasCartItems: boolean;
  cartSummary: string;
  onTransferSummaryToForm: (summary: string) => void;
}

export function ChatBotsWidget({
  lang,
  hasCartItems,
  cartSummary,
  onTransferSummaryToForm,
}: ChatBotsWidgetProps) {
  const [open, setOpen] = useState(false);
  const [activeBotId, setActiveBotId] = useState<ChatBotId>('menu');
  const [histories, setHistories] = useState<Record<ChatBotId, ChatMessage[]>>({
    menu: [],
    banquet: [],
    order: [],
  });
  const [input, setInput] = useState('');
  const [loadingBot, setLoadingBot] = useState<ChatBotId | null>(null);
  const [errors, setErrors] = useState<Record<ChatBotId, string | null>>({
    menu: null,
    banquet: null,
    order: null,
  });

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const ui = UI_COPY[lang];
  const activeBot = BOTS.find((b) => b.id === activeBotId) ?? BOTS[0];
  const activeMessages = histories[activeBotId];
  const errorText = errors[activeBotId];

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [open, activeBotId, activeMessages.length, loadingBot]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const requestBotReply = async (botId: ChatBotId, historyToSend: ChatMessage[]) => {
    setErrors((prev) => ({ ...prev, [botId]: null }));
    setLoadingBot(botId);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          botId,
          lang,
          cartSummary,
          messages: historyToSend.slice(-12).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { reply?: string; error?: string }
        | null;

      if (!response.ok || !payload?.reply) {
        setErrors((prev) => ({ ...prev, [botId]: payload?.error || ui.networkError }));
        return;
      }

      const replyMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: cleanPlainReply(payload.reply),
      };
      setHistories((prev) => ({
        ...prev,
        [botId]: [...prev[botId], replyMsg],
      }));
    } catch {
      setErrors((prev) => ({ ...prev, [botId]: ui.networkError }));
    } finally {
      window.clearTimeout(timeoutId);
      setLoadingBot((curr) => (curr === botId ? null : curr));
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loadingBot !== null) return;

    const botId = activeBotId;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...histories[botId], userMsg];
    setHistories((prev) => ({ ...prev, [botId]: nextHistory }));
    setInput('');
    await requestBotReply(botId, nextHistory);
  };

  const retryLastMessage = async () => {
    if (loadingBot !== null || activeMessages.length === 0) return;
    await requestBotReply(activeBotId, activeMessages);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const buildChatTranscript = () => {
    const recent = activeMessages.slice(-4);
    const lines = recent.map((m) =>
      m.role === 'user' ? `— ${m.text}` : `DAAM HOUSE: ${m.text}`,
    );
    return [ui.chatSummaryPrefix, ...lines].join('\n');
  };

  const renderBotIcon = (id: ChatBotId) => {
    if (id === 'menu') return <ChefHat className="h-4 w-4 shrink-0" />;
    if (id === 'banquet') return <Sparkles className="h-4 w-4 shrink-0" />;
    return <Truck className="h-4 w-4 shrink-0" />;
  };

  return (
    <>
      {/* Floating Chat Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            window.setTimeout(() => inputRef.current?.focus(), 200);
          }}
          className={`chat-launch fixed right-4 z-40 flex min-h-[48px] items-center gap-2.5 rounded-full border border-[#C9A45C]/40 bg-[#F8F1E2] px-5 text-sm font-semibold text-[#05291F] shadow-lg transition-all hover:bg-white sm:right-6 ${
            hasCartItems ? 'bottom-20 md:bottom-6' : 'bottom-5 sm:bottom-6'
          }`}
          aria-label={ui.launcherLabel}
        >
          <MessageSquare className="h-4 w-4 text-[#9A4B00]" />
          <span>{ui.launcherLabel}</span>
        </button>
      )}

      {/* Chat Panel */}
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={ui.panelTitle}
          className="fixed right-0 bottom-0 z-50 flex h-[85vh] w-full flex-col overflow-hidden border border-[#F8F1E2]/15 bg-[#072E23] text-[#F8F1E2] shadow-2xl sm:right-6 sm:bottom-6 sm:h-[620px] sm:max-h-[82vh] sm:w-[410px] sm:rounded-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#F8F1E2]/12 bg-[#0E4B39] px-5 py-4 text-[#F8F1E2]">
            <div className="min-w-0">
              <p className="font-display text-xl font-semibold tracking-wide">
                {ui.panelTitle}
              </p>
              <p className="truncate text-xs text-[#FAF7F2]/75">
                {activeBot.title[lang]} · {activeBot.subtitle[lang]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={ui.closeAria}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#FAF7F2]/20 text-[#FAF7F2] transition-colors hover:bg-[#072E23]/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 3-Bot Switcher Tabs */}
          <div
            role="tablist"
            aria-label={ui.panelTitle}
            className="grid grid-cols-3 gap-1.5 border-b border-[#F8F1E2]/10 bg-[#0A3628] p-2"
          >
            {BOTS.map((bot) => {
              const selected = bot.id === activeBotId;
              return (
                <button
                  key={bot.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveBotId(bot.id);
                  }}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-[#F8F1E2] text-[#05291F]'
                      : 'bg-[#0C3E2F] text-[#F8F1E2] hover:bg-white/10'
                  }`}
                >
                  {renderBotIcon(bot.id)}
                  <span className="truncate">{bot.shortLabel[lang]}</span>
                </button>
              );
            })}
          </div>

          {/* Messages Area */}
          <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
            {/* Bot Welcome Bubble */}
            <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-[#F8F1E2]/10 bg-[#0C3E2F] px-4 py-3 text-sm leading-relaxed text-[#F8F1E2]">
              {activeBot.welcome[lang]}
            </div>

            {/* Quick Prompt Buttons when thread is empty */}
            {activeMessages.length === 0 && (
              <div className="flex flex-col gap-2 pt-1">
                {activeBot.quickPrompts[lang].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="min-h-[42px] rounded-xl border border-[#F8F1E2]/15 bg-[#072E23] px-3.5 py-2 text-left text-xs font-medium text-[#F8F1E2] transition-colors hover:border-[#F8F1E2] hover:bg-white/10"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Conversation History */}
            {activeMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'rounded-tr-sm bg-[#F8F1E2] text-[#05291F]'
                      : 'rounded-tl-sm border border-[#F8F1E2]/10 bg-[#0C3E2F] text-[#F8F1E2]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loadingBot === activeBotId && (
              <div className="max-w-[75%] rounded-2xl rounded-tl-sm border border-[#F8F1E2]/10 bg-[#0C3E2F] px-4 py-3 text-xs font-medium text-[#BCCBC0]">
                {ui.thinking}
              </div>
            )}

            {errorText && (
              <div
                role="alert"
                className="flex flex-col gap-2.5 rounded-xl border border-[#8B2635]/20 bg-[#8B2635]/5 px-3.5 py-3 text-xs leading-relaxed text-[#FFA596]"
              >
                <p>{errorText}</p>
                {activeMessages.length > 0 && loadingBot === null && (
                  <button
                    type="button"
                    onClick={() => void retryLastMessage()}
                    className="inline-flex min-h-[36px] w-fit items-center gap-1.5 rounded-lg border border-[#8B2635]/30 bg-[#0C3E2F] px-3 text-xs font-semibold text-[#FFA596] transition-colors hover:bg-[#8B2635] hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{ui.retryBtn}</span>
                  </button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Handoff Bar once user has chatted */}
          {activeMessages.length > 0 && (
            <div className="flex items-center gap-2 border-t border-[#F8F1E2]/10 bg-[#0A3628]/70 px-4 py-2">
              <button
                type="button"
                onClick={() => {
                  const transcript = buildChatTranscript();
                  setOpen(false);
                  onTransferSummaryToForm(transcript);
                }}
                className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#F8F1E2]/20 bg-[#0C3E2F] px-3 text-xs font-semibold text-[#F8F1E2] transition-colors hover:bg-white/10"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span>{ui.toFormBtn}</span>
              </button>
              <a
                href={buildWhatsAppUrl(buildChatTranscript())}
                onClick={() => track('Contact', { method: 'whatsapp_chat' })}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#F8F1E2] px-3.5 text-xs font-semibold text-[#05291F] transition-colors hover:bg-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{ui.toWhatsappBtn}</span>
              </a>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#F8F1E2]/12 bg-[#0C3E2F] p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ui.placeholder}
              maxLength={600}
              className="min-h-[44px] flex-1 rounded-lg border border-[#F8F1E2]/15 bg-[#072E23] px-3.5 text-sm text-[#F8F1E2] placeholder:text-[#BCCBC0]/70 focus:border-[#F8F1E2] focus:bg-[#0C3E2F] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || loadingBot !== null}
              aria-label={ui.sendAria}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F8F1E2] text-[#05291F] transition-colors hover:bg-white disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
