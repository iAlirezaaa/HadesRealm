// Activate an actual top-level Chromium tab, not a document visibility override.
export async function nativeTabTarget(context, page) {
  const session = await context.newCDPSession(page);
  try {
    const { targetInfo } = await session.send('Target.getTargetInfo');
    if (targetInfo?.type !== 'page' || !targetInfo.targetId) throw new Error('Expected a native Chromium page target');
    return targetInfo.targetId;
  } finally {
    await session.detach();
  }
}

export async function activateNativeTab(browserSession, targetId) {
  if (!targetId) throw new Error('Native Chromium tab target is missing');
  await browserSession.send('Target.activateTarget', { targetId });
}
