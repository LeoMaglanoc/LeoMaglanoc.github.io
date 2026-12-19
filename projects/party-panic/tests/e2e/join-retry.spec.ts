import { expect, test } from '@playwright/test';

test('a canceled join cannot time out the next attempt and a failed join preserves the room', async ({ page }) => {
    // Let PeerJS register, then leave its WebRTC offers unanswered.
    let peers = 0;
    await page.route('https://0.peerjs.com/peerjs/id?*', (route) =>
        route.fulfill({ body: 'guest-' + ++peers, headers: { 'Access-Control-Allow-Origin': '*' } })
    );
    await page.routeWebSocket(/^wss:\/\/0\.peerjs\.com\/peerjs\?/, (socket) => {
        socket.send(JSON.stringify({ type: 'OPEN' }));
    });
    await page.clock.install();
    await page.goto('./?debug=1&room=host-room');
    const openCount = () =>
        page.evaluate(
            () =>
                window.partyDebug
                    .getLogs()
                    .filter(
                        (entry) => typeof entry === 'object' && entry && 'type' in entry && entry.type === 'peer-open'
                    ).length
        );
    const join = async (count: number) => {
        await page.locator('#continue').click();
        await expect.poll(openCount).toBe(count);
    };

    await join(1);
    await page.clock.fastForward(10000);
    await page.locator('#cancel').click();
    await page.locator('#join-open').click();
    await page.locator('#room').fill('host-room');
    await join(2);
    await page.clock.fastForward(6000);
    await expect(page.locator('#cancel')).toBeVisible();

    await page.clock.fastForward(10000);
    await expect(page.locator('#notice')).toContainText('15 seconds');
    await expect(page.locator('#room')).toHaveValue('host-room');
    await expect(page.locator('#continue')).toBeEnabled();
});
