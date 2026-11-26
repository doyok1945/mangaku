package com.mangaku.reader;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Spannable;
import android.text.SpannableString;
import android.text.style.ForegroundColorSpan;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.animation.DecelerateInterpolator;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.util.Locale;

/**
 * Standalone MANGAKU shell.
 *
 * The app owns the loading, error, and retry states, while the existing Next.js
 * application remains the single source of truth for content and authentication.
 */
public class MainActivity extends Activity {

    private static final String TAG = "MANGAKU";
    private static final String START_URL = "https://mangaku-iota.vercel.app/";
    private static final String APP_HOST = "mangaku-iota.vercel.app";
    private static final int FILE_CHOOSER_REQUEST = 7001;
    private static final long PAGE_TIMEOUT_MS = 30_000L;
    private static final long READY_POLL_MS = 300L;
    private static final int MAX_READY_CHECKS = 90;

    private static final String READY_JS =
            "(function(){try{"
                    + "var main=document.querySelector('main#main, main');"
                    + "var body=document.body;"
                    + "var text=body&&body.innerText?body.innerText.trim():'';"
                    + "var ready=document.documentElement.dataset.mangakuReady==='true';"
                    + "return !!(main&&text.length>0&&ready&&document.readyState==='complete');"
                    + "}catch(e){return false;}})()";

    private WebView webView;
    private FrameLayout webContainer;
    private FrameLayout loadingRoot;
    private View errorRoot;
    private ImageView loadingLogo;
    private TextView loadingTitle;
    private TextView loadingTagline;
    private ProgressBar loadingProgress;
    private TextView errorTitle;
    private TextView errorMessage;
    private Button retryButton;
    private ParticleView particleView;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingUrl = START_URL;
    private boolean pageReady;
    private boolean errorVisible;
    private boolean destroyed;
    private int readyChecks;

    private final Runnable pageTimeout = new Runnable() {
        @Override
        public void run() {
            if (!pageReady && !errorVisible) {
                showError(
                        getString(R.string.error_timeout_title),
                        getString(R.string.error_timeout_message)
                );
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT);
        setContentView(R.layout.activity_main);
        configureWindow();

        webContainer = findViewById(R.id.web_container);
        loadingRoot = findViewById(R.id.loading_root);
        errorRoot = findViewById(R.id.error_root);
        loadingLogo = findViewById(R.id.loading_logo);
        loadingTitle = findViewById(R.id.loading_title);
        loadingTagline = findViewById(R.id.loading_tagline);
        loadingProgress = findViewById(R.id.loading_progress);
        errorTitle = findViewById(R.id.error_title);
        errorMessage = findViewById(R.id.error_message);
        retryButton = findViewById(R.id.retry_button);
        particleView = findViewById(R.id.particles);

        applyLoadingBrand();
        retryButton.setOnClickListener(view -> retryLoad());

        showLoading();
        createWebView();
    }

    private void configureWindow() {
        Window window = getWindow();
        window.setStatusBarColor(getColor(R.color.mangaku_bg));
        window.setNavigationBarColor(getColor(R.color.mangaku_bg));

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                controller.setSystemBarsAppearance(
                        0,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                );
            }
        } else {
            window.getDecorView().setSystemUiVisibility(0);
        }

        View root = findViewById(R.id.root);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars =
                        insets.getInsets(WindowInsets.Type.systemBars());
                view.setPadding(0, bars.top, 0, bars.bottom);
                return insets;
            });
        } else {
            root.setFitsSystemWindows(true);
        }
    }

    private void applyLoadingBrand() {
        SpannableString brand = new SpannableString("MANGAKU");
        brand.setSpan(
                new ForegroundColorSpan(getColor(R.color.mangaku_gold)),
                4,
                6,
                Spannable.SPAN_EXCLUSIVE_EXCLUSIVE
        );
        loadingTitle.setText(brand);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void createWebView() {
        try {
            webView = new WebView(this);
            webView.setBackgroundColor(getColor(R.color.mangaku_bg));
            webView.setVisibility(View.INVISIBLE);
            webView.setAlpha(0f);
            webContainer.addView(webView, new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
            ));

            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(true);
            settings.setLoadWithOverviewMode(false);
            settings.setUseWideViewPort(true);
            settings.setSupportZoom(false);
            settings.setBuiltInZoomControls(false);
            settings.setDisplayZoomControls(false);
            settings.setJavaScriptCanOpenWindowsAutomatically(false);
            settings.setSupportMultipleWindows(false);
            settings.setMediaPlaybackRequiresUserGesture(true);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);
            settings.setDefaultTextEncodingName("utf-8");
            settings.setTextZoom(100);
            settings.setUserAgentString(
                    settings.getUserAgentString() + " MANGAKUAndroid/1.1.0"
            );

            CookieManager cookies = CookieManager.getInstance();
            cookies.setAcceptCookie(true);
            cookies.setAcceptThirdPartyCookies(webView, true);

            webView.setWebViewClient(new MangakuWebClient());
            webView.setWebChromeClient(new MangakuChromeClient());
            webView.setDownloadListener(new MangakuDownloadListener());

            webView.loadUrl(pendingUrl);
            handler.postDelayed(pageTimeout, PAGE_TIMEOUT_MS);
        } catch (Exception error) {
            Log.e(TAG, "WebView initialization failed", error);
            showError(
                    getString(R.string.error_initialization_title),
                    getString(R.string.error_initialization_message)
            );
        }
    }

    private void showLoading() {
        errorVisible = false;
        pageReady = false;
        readyChecks = 0;
        errorRoot.animate().cancel();
        errorRoot.setVisibility(View.GONE);
        errorRoot.setAlpha(0f);

        loadingRoot.animate().cancel();
        loadingRoot.setVisibility(View.VISIBLE);
        loadingRoot.setAlpha(1f);
        loadingRoot.setClickable(true);

        if (webView != null) {
            webView.animate().cancel();
            webView.setVisibility(View.INVISIBLE);
            webView.setAlpha(0f);
        }

        particleView.resume();
        animateLoadingContent();
    }

    private void animateLoadingContent() {
        float shift = dp(14);
        loadingLogo.animate().cancel();
        loadingLogo.setAlpha(0f);
        loadingLogo.setScaleX(0.82f);
        loadingLogo.setScaleY(0.82f);
        loadingLogo.animate()
                .alpha(1f)
                .scaleX(1f)
                .scaleY(1f)
                .setStartDelay(80L)
                .setDuration(620L)
                .setInterpolator(new DecelerateInterpolator())
                .start();

        loadingTitle.animate().cancel();
        loadingTitle.setAlpha(0f);
        loadingTitle.setTranslationY(shift);
        loadingTitle.animate()
                .alpha(1f)
                .translationY(0f)
                .setStartDelay(180L)
                .setDuration(620L)
                .setInterpolator(new DecelerateInterpolator())
                .start();

        loadingTagline.animate().cancel();
        loadingTagline.setAlpha(0f);
        loadingTagline.setTranslationY(shift);
        loadingTagline.animate()
                .alpha(1f)
                .translationY(0f)
                .setStartDelay(320L)
                .setDuration(620L)
                .setInterpolator(new DecelerateInterpolator())
                .start();

        loadingProgress.animate().cancel();
        loadingProgress.setAlpha(0f);
        loadingProgress.animate()
                .alpha(1f)
                .setStartDelay(420L)
                .setDuration(420L)
                .start();
    }

    private void revealWebView() {
        if (pageReady || errorVisible || destroyed) return;
        pageReady = true;
        handler.removeCallbacks(pageTimeout);

        loadingRoot.animate().cancel();
        loadingRoot.animate()
                .alpha(0f)
                .setDuration(420L)
                .withEndAction(() -> {
                    loadingRoot.setVisibility(View.GONE);
                    loadingRoot.setClickable(false);
                    particleView.pause();
                })
                .start();

        if (webView != null) {
            webView.setVisibility(View.VISIBLE);
            webView.setAlpha(0f);
            webView.animate()
                    .alpha(1f)
                    .setDuration(420L)
                    .start();
        }
    }

    private void showError(String title, String message) {
        if (errorVisible || destroyed) return;
        errorVisible = true;
        pageReady = false;
        handler.removeCallbacks(pageTimeout);

        errorTitle.setText(title);
        errorMessage.setText(message);

        loadingRoot.animate().cancel();
        loadingRoot.animate()
                .alpha(0f)
                .setDuration(180L)
                .withEndAction(() -> loadingRoot.setVisibility(View.GONE))
                .start();
        loadingRoot.setClickable(false);

        if (webView != null) {
            webView.animate().cancel();
            webView.animate()
                    .alpha(0f)
                    .setDuration(180L)
                    .withEndAction(() -> webView.setVisibility(View.INVISIBLE))
                    .start();
        }

        particleView.pause();
        errorRoot.animate().cancel();
        if (webView != null) webView.stopLoading();

        errorRoot.setVisibility(View.VISIBLE);
        errorRoot.setAlpha(0f);
        errorRoot.animate()
                .alpha(1f)
                .setDuration(280L)
                .start();
    }

    private void retryLoad() {
        if (destroyed) return;
        handler.removeCallbacks(pageTimeout);
        errorVisible = false;
        pageReady = false;
        readyChecks = 0;
        showLoading();

        if (webView == null) {
            createWebView();
            return;
        }

        webView.setVisibility(View.VISIBLE);
        webView.setAlpha(0f);
        webView.loadUrl(pendingUrl);
        handler.postDelayed(pageTimeout, PAGE_TIMEOUT_MS);
    }

    private void checkPageReady() {
        if (pageReady || errorVisible || destroyed || webView == null) return;
        webView.evaluateJavascript(READY_JS, value -> {
            if (pageReady || errorVisible || destroyed) return;
            if ("true".equals(value)) {
                handler.postDelayed(this::revealWebView, 140L);
                return;
            }
            if (readyChecks++ < MAX_READY_CHECKS) {
                handler.postDelayed(this::checkPageReady, READY_POLL_MS);
            }
        });
    }

    private boolean isAppUrl(Uri uri) {
        return uri != null
                && "https".equalsIgnoreCase(uri.getScheme())
                && APP_HOST.equalsIgnoreCase(uri.getHost());
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException exception) {
            Toast.makeText(this, "Tautan tidak dapat dibuka.", Toast.LENGTH_SHORT).show();
        }
    }

    private boolean handleUri(Uri uri) {
        if (uri == null) return true;
        String scheme = uri.getScheme();
        if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
            if (isAppUrl(uri)) return false;
            openExternal(uri);
            return true;
        }
        if ("mailto".equalsIgnoreCase(scheme) || "tel".equalsIgnoreCase(scheme)) {
            openExternal(uri);
            return true;
        }
        return true;
    }

    private boolean hasNetwork() {
        ConnectivityManager manager =
                (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (manager == null) return false;

        Network network = manager.getActiveNetwork();
        if (network == null) return false;
        NetworkCapabilities capabilities = manager.getNetworkCapabilities(network);
        return capabilities != null
                && capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private void handlePageFailure() {
        if (errorVisible) return;
        if (!hasNetwork()) {
            showError(
                    getString(R.string.error_title),
                    getString(R.string.error_message)
            );
        } else {
            showError(
                    getString(R.string.error_generic_title),
                    getString(R.string.error_generic_message)
            );
        }
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private class MangakuWebClient extends WebViewClient {

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleUri(request.getUrl());
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleUri(Uri.parse(url));
        }

        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            super.onPageStarted(view, url, favicon);
            if (url == null || url.startsWith("about:")) return;
            pendingUrl = url;
            if (!pageReady && !errorVisible) {
                handler.removeCallbacks(pageTimeout);
                handler.postDelayed(pageTimeout, PAGE_TIMEOUT_MS);
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            if (errorVisible || pageReady) return;
            if (url == null || url.startsWith("about:")) return;
            readyChecks = 0;
            handler.postDelayed(MainActivity.this::checkPageReady, 180L);
        }

        @Override
        public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
        ) {
            if (request.isForMainFrame()) {
                Log.w(TAG, "Main frame error: " + error.getErrorCode());
                handlePageFailure();
            }
        }

        @Override
        public void onReceivedHttpError(
                WebView view,
                WebResourceRequest request,
                android.webkit.WebResourceResponse errorResponse
        ) {
            if (request.isForMainFrame() && errorResponse.getStatusCode() >= 500) {
                Log.w(TAG, "Main frame HTTP " + errorResponse.getStatusCode());
                showError(
                        getString(R.string.error_server_title),
                        getString(R.string.error_server_message)
                );
            }
        }

        @Override
        public void onReceivedSslError(
                WebView view,
                SslErrorHandler handler,
                SslError error
        ) {
            handler.cancel();
            Log.w(TAG, "SSL error: " + error.getPrimaryError());
            showError(
                    getString(R.string.error_generic_title),
                    getString(R.string.error_generic_message)
            );
        }
    }

    private class MangakuChromeClient extends WebChromeClient {

        @Override
        public boolean onShowFileChooser(
                WebView webView,
                ValueCallback<Uri[]> callback,
                FileChooserParams params
        ) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(null);
            }
            filePathCallback = callback;

            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType(acceptType(params));
            if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            }

            try {
                startActivityForResult(
                        Intent.createChooser(intent, "Pilih gambar"),
                        FILE_CHOOSER_REQUEST
                );
            } catch (ActivityNotFoundException exception) {
                callback.onReceiveValue(null);
                filePathCallback = null;
                Toast.makeText(
                        MainActivity.this,
                        "Tidak ada aplikasi pemilih file.",
                        Toast.LENGTH_SHORT
                ).show();
            }
            return true;
        }

        @Override
        public boolean onConsoleMessage(android.webkit.ConsoleMessage message) {
            Log.d(TAG, "JS " + message.message() + " @" + message.lineNumber());
            return true;
        }

        private String acceptType(FileChooserParams params) {
            String[] accepted = params.getAcceptTypes();
            if (accepted != null) {
                for (String value : accepted) {
                    if (value != null && value.toLowerCase(Locale.ROOT).contains("image")) {
                        return "image/*";
                    }
                }
            }
            return "*/*";
        }
    }

    private class MangakuDownloadListener implements DownloadListener {
        @Override
        public void onDownloadStart(
                String url,
                String userAgent,
                String contentDisposition,
                String mimetype,
                long contentLength
        ) {
            openExternal(Uri.parse(url));
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (errorVisible) {
            super.onBackPressed();
            return;
        }
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == FILE_CHOOSER_REQUEST) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                ClipData clipData = data.getClipData();
                if (clipData != null) {
                    results = new Uri[clipData.getItemCount()];
                    for (int index = 0; index < clipData.getItemCount(); index++) {
                        results[index] = clipData.getItemAt(index).getUri();
                    }
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        if (particleView != null) particleView.pause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
        if (particleView != null && loadingRoot != null
                && loadingRoot.getVisibility() == View.VISIBLE) {
            particleView.resume();
        }
    }

    @Override
    protected void onDestroy() {
        destroyed = true;
        handler.removeCallbacksAndMessages(null);
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (webView != null) {
            webView.stopLoading();
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
