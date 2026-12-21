export async function downloadCodExport(storeId: string, id: string, filename: string): Promise<void> {
  const response = await fetch(`/api/merchant/cod-settlements/${id}/export`, {
    headers: { 'x-store-id': storeId },
  });
  if (!response.ok) throw new Error('EXPORT_FAILED');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}