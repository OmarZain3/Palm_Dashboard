<?php
/**
 * Plugin Name: Hidden Deals
 * Description: Embeds the Hidden Deals React admin dashboard in WordPress.
 * Version: 1.0.0
 * Author: Hidden Deals
 * License: GPL-2.0-or-later
 * Text Domain: hidden-deals
 */

if (!defined('ABSPATH')) {
    exit;
}

define('HIDDEN_DEALS_VERSION', '1.0.0');
define('HIDDEN_DEALS_PLUGIN_FILE', __FILE__);
define('HIDDEN_DEALS_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('HIDDEN_DEALS_PLUGIN_URL', plugin_dir_url(__FILE__));

/**
 * @return array<string, mixed>|null
 */
function hidden_deals_read_vite_manifest() {
    $manifest_path = HIDDEN_DEALS_PLUGIN_DIR . 'dist/.vite/manifest.json';
    if (!is_readable($manifest_path)) {
        $legacy = HIDDEN_DEALS_PLUGIN_DIR . 'dist/manifest.json';
        if (is_readable($legacy)) {
            $manifest_path = $legacy;
        } else {
            return null;
        }
    }

    $raw = file_get_contents($manifest_path);
    if ($raw === false) {
        return null;
    }

    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

/**
 * @param array<string, mixed> $manifest
 * @return array{js: string[], css: string[]}|null
 */
function hidden_deals_manifest_assets(array $manifest) {
    $entry_key = null;

    if (isset($manifest['index.html']) && is_array($manifest['index.html'])) {
        $entry_key = 'index.html';
    } else {
        foreach ($manifest as $key => $value) {
            if (!is_string($key)) {
                continue;
            }
            if (!is_array($value)) {
                continue;
            }
            if (!empty($value['isEntry']) && isset($value['file']) && is_string($value['file'])) {
                $entry_key = $key;
                break;
            }
        }
    }

    if ($entry_key === null || !isset($manifest[$entry_key]) || !is_array($manifest[$entry_key])) {
        return null;
    }

    /** @var array<string, true> $visited */
    $visited = [];
    /** @var string[] $js */
    $js = [];

    $visit = static function (string $key) use (&$visit, &$visited, &$js, $manifest) {
        if (isset($visited[$key])) {
            return;
        }
        if (!isset($manifest[$key]) || !is_array($manifest[$key])) {
            return;
        }

        $visited[$key] = true;
        $node = $manifest[$key];

        if (!empty($node['imports']) && is_array($node['imports'])) {
            foreach ($node['imports'] as $import_key) {
                if (is_string($import_key)) {
                    $visit($import_key);
                }
            }
        }

        if (!empty($node['file']) && is_string($node['file'])) {
            $file = $node['file'];
            $len = strlen($file);
            if ($len >= 3 && substr($file, -3) === '.js') {
                $js[] = $file;
            }
        }
    };

    $visit($entry_key);

    $entry = $manifest[$entry_key];
    $css = [];
    if (!empty($entry['css']) && is_array($entry['css'])) {
        foreach ($entry['css'] as $css_file) {
            if (is_string($css_file)) {
                $css[] = $css_file;
            }
        }
    }

    if ($js === []) {
        return null;
    }

    return ['js' => $js, 'css' => $css];
}

function hidden_deals_admin_menu() {
    add_menu_page(
        __('Hidden Deals', 'hidden-deals'),
        __('Hidden Deals', 'hidden-deals'),
        'manage_options',
        'hidden-deals',
        'hidden_deals_render_admin_page',
        'dashicons-chart-area',
        58
    );
}
add_action('admin_menu', 'hidden_deals_admin_menu');

function hidden_deals_render_admin_page() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You do not have permission to access this page.', 'hidden-deals'));
    }

    echo '<div class="wrap">';
    echo '<h1>' . esc_html__('Hidden Deals', 'hidden-deals') . '</h1>';
    echo '<div id="root"></div>';
    echo '</div>';
}

function hidden_deals_admin_enqueue_scripts($hook_suffix) {
    if ($hook_suffix !== 'toplevel_page_hidden-deals') {
        return;
    }

    $manifest = hidden_deals_read_vite_manifest();
    if ($manifest === null) {
        add_action(
            'admin_notices',
            static function () {
                echo '<div class="notice notice-error"><p>';
                echo esc_html__(
                    'Hidden Deals: Vite build output not found. Run `npm install` and `npm run build` in the frontend directory.',
                    'hidden-deals'
                );
                echo '</p></div>';
            }
        );
        return;
    }

    $assets = hidden_deals_manifest_assets($manifest);
    if ($assets === null) {
        add_action(
            'admin_notices',
            static function () {
                echo '<div class="notice notice-error"><p>';
                echo esc_html__(
                    'Hidden Deals: Could not parse Vite manifest. Rebuild the frontend.',
                    'hidden-deals'
                );
                echo '</p></div>';
            }
        );
        return;
    }

    $deps = [];
    $handle_base = 'hidden-deals';

    foreach ($assets['js'] as $index => $rel_js) {
        $handle = $handle_base . '-js-' . (string) $index;
        $url = HIDDEN_DEALS_PLUGIN_URL . 'dist/' . ltrim(str_replace('\\', '/', $rel_js), '/');
        wp_enqueue_script(
            $handle,
            $url,
            $deps,
            HIDDEN_DEALS_VERSION,
            true
        );
        $deps[] = $handle;
    }

    foreach ($assets['css'] as $index => $rel_css) {
        $handle = $handle_base . '-css-' . (string) $index;
        $url = HIDDEN_DEALS_PLUGIN_URL . 'dist/' . ltrim(str_replace('\\', '/', $rel_css), '/');
        wp_enqueue_style($handle, $url, [], HIDDEN_DEALS_VERSION);
    }
}
add_action('admin_enqueue_scripts', 'hidden_deals_admin_enqueue_scripts');
