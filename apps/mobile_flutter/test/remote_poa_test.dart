import 'package:flutter_test/flutter_test.dart';
import 'package:mashya/features/guidance/remote_poa.dart';

void main() {
  group('remote power-of-attorney guidance', () {
    test('shows the documented cases flow to Egyptian citizens', () {
      final result = getRemotePoaGuidance(citizen: true, casesPoa: true);

      expect(result, isA<SupportedRemotePoa>());
      final guidance = result as SupportedRemotePoa;
      expect(guidance.steps, hasLength(4));
      expect(guidance.source.url, startsWith('https://mcit.gov.eg/'));
      expect(guidance.source.publishedDate, '7 November 2026');
    });

    test('abstains for non-citizens and other power-of-attorney types', () {
      expect(
        getRemotePoaGuidance(citizen: false, casesPoa: true),
        isA<LimitedRemotePoa>(),
      );
      expect(
        getRemotePoaGuidance(citizen: true, casesPoa: false),
        isA<LimitedRemotePoa>(),
      );
    });
  });
}
