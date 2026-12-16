import { parseSseFrame, resolveChannelForRole } from '@/features/realtime';

describe('realtime SSE parser & channel resolver', () => {
  it('maps staff roles to the expected SSE channel', () => {
    expect(resolveChannelForRole('CHEF')).toBe('KITCHEN');
    expect(resolveChannelForRole('CASHIER')).toBe('CASHIER');
    expect(resolveChannelForRole('WAITER')).toBe('ALL');
    expect(resolveChannelForRole('MANAGER')).toBe('ALL');
    expect(resolveChannelForRole('ADMIN')).toBe('ALL');
    expect(resolveChannelForRole(null)).toBeNull();
  });

  it('parses SSE event frame with JSON payload cleanly', () => {
    const frame = [
      'event: ORDER_CREATED',
      'data: {"id":12,"orderCode":"ORD-20261216-0012","tableName":"Bàn 02"}',
    ].join('\n');

    const msg = parseSseFrame(frame);
    expect(msg).not.toBeNull();
    expect(msg?.event).toBe('ORDER_CREATED');
    expect(msg?.payload).toEqual({
      id: 12,
      orderCode: 'ORD-20261216-0012',
      tableName: 'Bàn 02',
    });
  });

  it('ignores comment keepalive frames and unknown events', () => {
    expect(parseSseFrame(': keepalive')).toBeNull();
    expect(parseSseFrame('event: UNKNOWN_EVENT\ndata: {}')).toBeNull();
  });
});
