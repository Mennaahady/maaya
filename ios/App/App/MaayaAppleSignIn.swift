import Foundation
import Capacitor
import AuthenticationServices
import CryptoKit

/// Sign in with Apple through the phone's own sheet (Face ID), instead of Apple's web page in a browser sheet.
/// The page sends a random nonce. Apple gets its SHA-256, and the identity token that comes back carries that hash,
/// which Supabase checks against the raw nonce the page keeps.
@objc(MaayaAppleSignInPlugin)
public class MaayaAppleSignInPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "MaayaAppleSignInPlugin"
    public let jsName = "MaayaAppleSignIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise)
    ]

    private var pendingCall: CAPPluginCall?
    private var controller: ASAuthorizationController?

    @objc func authorize(_ call: CAPPluginCall) {
        guard let nonce = call.getString("nonce"), !nonce.isEmpty else {
            call.reject("A nonce is required.", "failed")
            return
        }
        DispatchQueue.main.async {
            if self.pendingCall != nil {
                call.reject("Sign in with Apple is already open.", "failed")
                return
            }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            request.nonce = MaayaAppleSignInPlugin.sha256(nonce)
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.pendingCall = call
            self.controller = controller
            controller.performRequests()
        }
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let call = pendingCall
        finish()
        guard let call = call else { return }
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let token = String(data: tokenData, encoding: .utf8) else {
            call.reject("Apple did not return an identity token.", "failed")
            return
        }
        // Apple gives the name only the first time this Apple Account signs in to the app.
        var result: [String: Any] = ["identityToken": token]
        if let given = credential.fullName?.givenName { result["givenName"] = given }
        if let family = credential.fullName?.familyName { result["familyName"] = family }
        call.resolve(result)
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let call = pendingCall
        finish()
        guard let call = call else { return }
        if let failure = error as? ASAuthorizationError, failure.code == .canceled {
            call.reject("canceled", "canceled")
        } else {
            call.reject(error.localizedDescription, "failed")
        }
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    private func finish() {
        pendingCall = nil
        controller = nil
    }

    private static func sha256(_ text: String) -> String {
        SHA256.hash(data: Data(text.utf8)).map { String(format: "%02x", $0) }.joined()
    }
}

/// Capacitor finds plugins that ship as packages by itself. This one lives in the app, so it is added here.
class MaayaBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(MaayaAppleSignInPlugin())
    }
}
