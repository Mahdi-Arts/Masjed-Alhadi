<?php
/**
 * Plugin Name: Masjed Alhadi Site Typography
 * Description: Site-wide, locally hosted Vazirmatn variable typography for the Masjed Alhadi preview.
 * Version: 1.0.2
 * Requires at least: 6.4
 * Requires PHP: 7.4
 * Text Domain: masjed-alhadi-site-typography
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** Enqueue the same content typography on the frontend and editor canvas. */
function masjed_alhadi_site_typography_enqueue_styles() {
	$relative_path = 'assets/site-typography.css';
	$absolute_path = plugin_dir_path( __FILE__ ) . $relative_path;
	$font_path     = plugin_dir_path( __FILE__ ) . 'assets/fonts/vazirmatn-variable.woff2';
	$version       = max(
		file_exists( $absolute_path ) ? filemtime( $absolute_path ) : 0,
		file_exists( $font_path ) ? filemtime( $font_path ) : 0
	);

	wp_enqueue_style(
		'masjed-alhadi-site-typography',
		plugin_dir_url( __FILE__ ) . $relative_path,
		array(),
		$version ? (string) $version : '1.0.2'
	);
}
add_action( 'enqueue_block_assets', 'masjed_alhadi_site_typography_enqueue_styles', 30 );
