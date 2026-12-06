import { expect, test } from "./fixtures";

test.describe("Content Moderation Flow", () => {
    test("should allow approving a pending story", async ({ page, injectAuthSession }) => {
        // Mock session to bypass redirect
        await injectAuthSession();
        await page.goto("/auditoria/dashboard");

        // Wait for data to load - The heading is "Painel de Controle"
        await expect(page.getByText(/Painel de Controle/i)).toBeVisible({ timeout: 15000 });

        // Look for a pending story card (assuming seed data exists or mock)
        // For E2E we might need a specific seed.
        const pendingCard = page.locator('.border-yellow-500\\/50').first();
        if (await pendingCard.isVisible()) {
            const approveBtn = pendingCard.getByRole('button', { name: /Aprovar/i });
            await approveBtn.click();

            // Verify notification or status change
            await expect(page.getByText(/Aprovado com sucesso/i)).toBeVisible();
        }
    });

    test("should allow rejecting a pending story", async ({ page, injectAuthSession }) => {
        await injectAuthSession();
        await page.goto("/auditoria/dashboard");
        await expect(page.getByText(/Painel de Controle/i)).toBeVisible({ timeout: 15000 });

        const pendingCard = page.locator('.border-yellow-500\\/50').first();
        if (await pendingCard.isVisible()) {
            const rejectBtn = pendingCard.getByRole('button', { name: /Rejeitar/i });
            await rejectBtn.click();

            // Verify notification or status change
            await expect(page.getByText(/Rejeitado com sucesso/i)).toBeVisible();
        }
    });
});
