import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { DishItem, FormatOption, SHOWS_OTHER_DISH, formatSom } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { ResilientImage } from './ResilientImage';

interface DishDetailModalProps {
  dish: DishItem | null;
  lang: Language;
  onClose: () => void;
  onAdd: (dish: DishItem, format: FormatOption, quantity: number) => void;
}

export function DishDetailModal({ dish, lang, onClose, onAdd }: DishDetailModalProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const t = TRANSLATIONS[lang].modal;

  useEffect(() => {
    setSelectedIndex(0);
    setQuantity(1);
  }, [dish?.id]);

  useEffect(() => {
    if (!dish) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dish, onClose]);

  if (!dish) return null;

  const selectedFormat = dish.formats[selectedIndex] ?? dish.formats[0];

  const handleConfirm = () => {
    onAdd(dish, selectedFormat, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#01140F]/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#F8F1E2]/15 bg-[#072E23] text-[#F8F1E2] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeAria}
          className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-[#F8F1E2]/15 bg-[#072E23]/95 text-[#F8F1E2] transition-colors hover:bg-[#F8F1E2] hover:text-[#05291F]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="overflow-y-auto">
          {dish.image && !SHOWS_OTHER_DISH.has(dish.id) && (
            <div className="aspect-[16/10] w-full bg-[#0A3628]">
              <ResilientImage
                src={dish.image}
                alt={dish.name[lang]}
                cropMode={dish.cropMode ?? 'full'}
                loading="eager"
              />
            </div>
          )}

          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[#BCCBC0] uppercase">
                {dish.category[lang]} · DAAM HOUSE
              </p>
              <h3
                id="dish-modal-title"
                className="font-display mt-2 text-3xl leading-tight font-semibold text-[#F8F1E2] sm:text-4xl"
              >
                {dish.name[lang]}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-[#BCCBC0]">
                {dish.shortDescription[lang]}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-[0.12em] text-[#F8F1E2] uppercase">
                {t.chooseFormat}
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {dish.formats.map((fmt, index) => {
                  const active = index === selectedIndex;
                  const fmtLabel = lang === 'ky' && fmt.labelKy ? fmt.labelKy : fmt.label;
                  return (
                    <button
                      key={fmt.label}
                      type="button"
                      onClick={() => setSelectedIndex(index)}
                      className={`min-h-[44px] rounded-lg border px-4 py-2 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#F8F1E2] bg-[#F8F1E2] text-[#05291F]'
                          : 'border-[#F8F1E2]/20 bg-[#0C3E2F] text-[#F8F1E2] hover:border-[#F8F1E2]'
                      }`}
                    >
                      <span className="tabular-nums">{fmtLabel}</span>
                      {fmt.price !== null && (
                        <span
                          className={`ml-2 tabular-nums ${
                            active ? 'text-[#05291F]/80' : 'text-[#BCCBC0]'
                          }`}
                        >
                          · {formatSom(fmt.price)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedFormat.price === null && (
                <p className="mt-2.5 text-sm text-[#BCCBC0]">
                  {selectedFormat.priceNote?.[lang] ?? t.priceConfirmedOnOrder}
                </p>
              )}
            </div>

            {dish.ingredients[lang].length > 0 && (
              <div className="border-t border-[#F8F1E2]/10 pt-5">
                <p className="text-xs font-semibold tracking-[0.12em] text-[#F8F1E2] uppercase">
                  {t.ingredientsTitle}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#F8F1E2]">
                  {dish.ingredients[lang].join(', ')}.
                </p>
                {dish.note && (
                  <p className="mt-3 text-sm text-[#BCCBC0]">{dish.note[lang]}</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#F8F1E2]/10 bg-[#0C3E2F] px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center justify-between gap-4 sm:justify-start">
            <div className="flex items-center rounded-lg border border-[#F8F1E2]/20 bg-[#072E23]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label={t.decreaseAria}
                className="flex h-11 w-11 items-center justify-center text-[#F8F1E2] transition-colors hover:bg-white/10"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-9 text-center text-sm font-semibold tabular-nums text-[#F8F1E2]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label={t.increaseAria}
                className="flex h-11 w-11 items-center justify-center text-[#F8F1E2] transition-colors hover:bg-white/10"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="text-right sm:text-left">
              <p className="text-xs text-[#BCCBC0]">{t.costLabel}</p>
              <p className="text-base font-semibold tabular-nums text-[#F8F1E2]">
                {selectedFormat.price !== null
                  ? formatSom(selectedFormat.price * quantity)
                  : t.onRequestShort}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[48px] w-full rounded-lg bg-[#F8F1E2] px-6 text-sm font-semibold text-[#05291F] transition-colors hover:bg-white sm:w-auto"
          >
            {t.addBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
