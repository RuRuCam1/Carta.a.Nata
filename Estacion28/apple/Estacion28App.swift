import SwiftUI
import UIKit
import WebKit

@main
struct Estacion28App: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 0.07, green: 0.08, blue: 0.20).ignoresSafeArea()
                if let archivo = Bundle.main.url(forResource: "Estacion28-Album", withExtension: "html") {
                    ViajeWeb(archivo: archivo)
                } else {
                    Text("Falta el álbum. Genera los recursos y vuelve a compilar.")
                        .foregroundColor(.white)
                        .padding()
                }
            }
            .preferredColorScheme(.dark)
        }
    }
}

struct ViajeWeb: UIViewRepresentable {
    let archivo: URL
    func makeCoordinator() -> Controlador { Controlador(archivo: archivo) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.loadFileURL(archivo, allowingReadAccessTo: archivo)
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}

    @MainActor
    final class Controlador: NSObject, WKNavigationDelegate, WKUIDelegate {
        let archivo: URL
        init(archivo: URL) { self.archivo = archivo }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url,
                  url.isFileURL, url.standardizedFileURL == archivo.standardizedFileURL,
                  navigationAction.targetFrame?.isMainFrame == true else {
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            guard frame.isMainFrame, let root = webView.window?.rootViewController,
                  root.presentedViewController == nil else {
                completionHandler(false)
                return
            }
            let alert = UIAlertController(title: "Estación 28", message: message, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "Cancelar", style: .cancel) { _ in completionHandler(false) })
            alert.addAction(UIAlertAction(title: "Continuar", style: .default) { _ in completionHandler(true) })
            root.present(alert, animated: true)
        }
    }
}
