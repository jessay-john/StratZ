import { Button } from '@/components/ui/button';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { BacktestTrade } from '@/types/api';
import { formatPrice, formatUtc, num } from '@/utils/format';

export function TradesTable({ trades, page, pageSize, total, onPage }: { trades: BacktestTrade[]; page: number; pageSize: number; total?: number; onPage: (p: number) => void }) {
  const pages = total ? Math.max(1, Math.ceil(total / pageSize)) : undefined;
  return (
    <div className="space-y-2">
      <Table>
        <THead><TR><TH>Entry</TH><TH>Side</TH><TH className="text-right">Entry px</TH><TH className="text-right">Exit px</TH><TH className="text-right">P/L</TH><TH className="text-right">R</TH><TH>Exit</TH></TR></THead>
        <TBody>
          {trades.map((t) => {
            const pnl = num(t.pnl) ?? 0;
            return (
              <TR key={t.id}>
                <TD className="text-xs">{formatUtc(t.entry_ts)}</TD>
                <TD><Badge tone={t.direction === 'long' ? 'bull' : 'bear'}>{t.direction === 'long' ? 'BUY' : 'SELL'}</Badge></TD>
                <TD className="num text-right">{formatPrice(t.entry_price)}</TD><TD className="num text-right">{formatPrice(t.exit_price)}</TD>
                <TD className={`num text-right ${pnl >= 0 ? 'text-bull' : 'text-bear'}`}>{pnl.toFixed(2)}</TD>
                <TD className="num text-right">{num(t.r_multiple) !== null ? (num(t.r_multiple) as number).toFixed(2) : '—'}</TD>
                <TD className="text-xs">{t.exit_reason}</TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Page {page}{pages ? ` of ${pages}` : ''}{total ? ` · ${total} trades` : ''}</span>
        <span className="space-x-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={pages ? page >= pages : trades.length < pageSize} onClick={() => onPage(page + 1)}>Next</Button></span>
      </div>
    </div>
  );
}
