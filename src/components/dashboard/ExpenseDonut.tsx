import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CHART_COLORS } from '../../domain/defaults';
import type { Slice } from '../../domain/monthSummary';
import type { Category } from '../../domain/types';
import { formatCad } from '../../lib/format';
import { CategoryIcon } from '../ui/CategoryIcon';

interface Props {
  slices: Slice[];
  totalCents: number;
  categoryById: Map<string, Category>;
}

const OTHER_COLOR = 'var(--muted)';
const percent = (share: number) => `${Math.round(share * 100)} %`;

/** Anneau des dépenses par catégorie, avec une légende qui sert aussi de tableau. */
export function ExpenseDonut({ slices, totalCents, categoryById }: Props) {
  if (slices.length === 0) {
    return <p className="rounded-3xl bg-card p-6 text-center text-muted">Aucune dépense ce mois-ci.</p>;
  }

  const rows = slices.map((s, i) => {
    const category = s.categoryId ? categoryById.get(s.categoryId) : undefined;
    return {
      ...s,
      key: s.categoryId ?? 'autres',
      name: s.categoryId ? (category?.name ?? 'Catégorie supprimée') : 'Autres',
      category,
      color: s.categoryId ? CHART_COLORS[i % CHART_COLORS.length]! : OTHER_COLOR,
    };
  });

  return (
    <div className="rounded-3xl bg-card p-4">
      <div className="relative mx-auto h-52 w-52">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={rows}
              dataKey="cents"
              nameKey="name"
              innerRadius="68%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              cornerRadius={4}
              paddingAngle={rows.length > 1 ? 1.5 : 0}
              stroke="var(--card)"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {rows.map((r) => (
                <Cell key={r.key} fill={r.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                const row = active ? (payload?.[0]?.payload as (typeof rows)[number] | undefined) : undefined;
                if (!row) return null;
                return (
                  <div className="rounded-xl bg-ink px-3 py-2 text-xs text-card shadow-lg">
                    <p className="font-semibold">{row.name}</p>
                    <p className="tabular">
                      {formatCad(row.cents)} · {percent(row.share)}
                    </p>
                  </div>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-muted">Total des sorties</span>
          <span className="tabular text-lg font-extrabold">{formatCad(totalCents)}</span>
        </div>
      </div>

      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Dépenses par catégorie</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-line first:border-0">
              <td className="py-2 pr-2">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: r.color }} aria-hidden />
                  {r.category && <CategoryIcon category={r.category} size="sm" />}
                  <span className="font-medium">{r.name}</span>
                </span>
              </td>
              <td className="tabular py-2 text-right text-muted">{percent(r.share)}</td>
              <td className="tabular py-2 pl-3 text-right font-semibold">{formatCad(r.cents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
