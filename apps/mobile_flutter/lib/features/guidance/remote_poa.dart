sealed class RemotePoaResult {
  const RemotePoaResult({required this.source});

  final RemotePoaSource source;
}

final class SupportedRemotePoa extends RemotePoaResult {
  const SupportedRemotePoa({
    required super.source,
    required this.title,
    required this.steps,
  });

  final String title;
  final List<String> steps;
}

final class LimitedRemotePoa extends RemotePoaResult {
  const LimitedRemotePoa({required super.source, required this.message});

  final String message;
}

class RemotePoaSource {
  const RemotePoaSource({
    required this.title,
    required this.url,
    required this.publishedDate,
    required this.checkedDate,
  });

  final String title;
  final String url;
  final String publishedDate;
  final String checkedDate;
}

const _source = RemotePoaSource(
  title: 'MCIT: remote general power of attorney for cases',
  url: 'https://mcit.gov.eg/ar/Media_Center/Latest_News/News/121620',
  publishedDate: '7 November 2026',
  checkedDate: '22 November 2026',
);

/// Returns a supported flow only for the single population and service in the
/// reviewed MCIT announcement. Everything else fails closed.
RemotePoaResult getRemotePoaGuidance({
  required bool citizen,
  required bool casesPoa,
}) {
  if (!citizen || !casesPoa) {
    return const LimitedRemotePoa(
      source: _source,
      message:
          'The available source covers only Egyptian citizens using the remote general power of attorney for cases. We do not have enough verified information for this situation.',
    );
  }

  return const SupportedRemotePoa(
    source: _source,
    title: 'Remote general power of attorney for cases',
    steps: [
      'Sign in to Egypt Digital and select the remote general power of attorney for cases.',
      'Enter the transaction details and pay the fee shown on the official service.',
      'Use the Digital Identity app for eligibility and intent verification, then electronic signing.',
      'Follow the official service for delivery instructions.',
    ],
  );
}
