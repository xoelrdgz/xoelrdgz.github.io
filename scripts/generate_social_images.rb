#!/usr/bin/env ruby
# frozen_string_literal: true

require "cgi"
require "date"
require "fileutils"
require "open3"
require "tmpdir"
require "yaml"

ROOT = File.expand_path("..", __dir__)
OG_DIR = File.join(ROOT, "assets", "og")
FONTS_DIR = File.join(ROOT, "assets", "fonts")
FAVICON_SOURCE = File.join(ROOT, "assets", "favicon.svg")
STYLE_SOURCE = File.join(ROOT, "css", "style.css")

def css_token(name, theme: :dark)
  source = File.read(STYLE_SOURCE, encoding: "UTF-8")
  scope = if theme == :light
            source.match(/\[data-theme="light"\]\s*\{(.*?)\n\}/m)&.[](1)
          else
            source.match(/:root\s*\{(.*?)\n\}/m)&.[](1)
          end
  raise "Missing #{theme} color scope in #{STYLE_SOURCE}" unless scope

  value = scope.match(/#{Regexp.escape(name)}:\s*(oklch\([^)]+\))/)&.[](1)
  raise "Missing #{name} in #{theme} color scope" unless value

  value
end


def oklch_to_hex(value)
  match = value.match(/oklch\(\s*([0-9.]+)(%?)\s+([0-9.]+)\s+([0-9.]+)/)
  raise "Unsupported OKLCH color: #{value}" unless match

  lightness = match[1].to_f
  lightness /= 100 if match[2] == "%"
  chroma = match[3].to_f
  hue = match[4].to_f * Math::PI / 180
  a = chroma * Math.cos(hue)
  b = chroma * Math.sin(hue)

  l = (lightness + (0.3963377774 * a) + (0.2158037573 * b))**3
  m = (lightness - (0.1055613458 * a) - (0.0638541728 * b))**3
  s = (lightness - (0.0894841775 * a) - (1.2914855480 * b))**3
  linear = [
    (4.0767416621 * l) - (3.3077115913 * m) + (0.2309699292 * s),
    (-1.2684380046 * l) + (2.6097574011 * m) - (0.3413193965 * s),
    (-0.0041960863 * l) - (0.7034186147 * m) + (1.707614701 * s)
  ]
  srgb = linear.map { |component| component <= 0.0031308 ? 12.92 * component : (1.055 * (component**(1.0 / 2.4))) - 0.055 }
  "##{srgb.map { |component| [[(component * 255).round, 0].max, 255].min.to_s(16).rjust(2, "0") }.join.upcase}"
end


COLORS = {
  background: oklch_to_hex(css_token("--color-bg")),
  text: oklch_to_hex(css_token("--color-text")),
  secondary: oklch_to_hex(css_token("--color-text-2")),
  border: oklch_to_hex(css_token("--color-border")),
  accent: oklch_to_hex(css_token("--color-accent"))
}.freeze

LIGHT_COLORS = {
  background: oklch_to_hex(css_token("--color-bg", theme: :light)),
  text: oklch_to_hex(css_token("--color-text", theme: :light)),
  accent: oklch_to_hex(css_token("--color-accent", theme: :light))
}.freeze

Content = Data.define(:key, :title, :description, :kind, :metadata)

def front_matter(path)
  source = File.read(path, encoding: "UTF-8")
  match = source.match(/\A---\s*\n(.*?)\n---\s*\n/m)
  raise "Missing front matter in #{path}" unless match

  YAML.safe_load(match[1], permitted_classes: [Date, Time], aliases: false) || {}
end

def site_content
  config = YAML.safe_load_file(File.join(ROOT, "_config.yml"), permitted_classes: [Date, Time], aliases: false)
  projects_index = front_matter(File.join(ROOT, "projects", "index.html"))
  writeups_index = front_matter(File.join(ROOT, "writeups", "index.html"))

  content = [
    Content.new(
      key: "home",
      title: config.fetch("title"),
      description: config.fetch("description").strip,
      kind: "PORTFOLIO",
      metadata: "CYBERSECURITY / SYSTEMS / SOFTWARE"
    ),
    Content.new(
      key: "projects",
      title: projects_index.fetch("title"),
      description: projects_index.fetch("description"),
      kind: "PROJECTS",
      metadata: "SOFTWARE / SECURITY / SYSTEMS"
    ),
    Content.new(
      key: "writeups",
      title: writeups_index.fetch("title"),
      description: writeups_index.fetch("description"),
      kind: "WRITEUPS",
      metadata: "SECURITY / RESEARCH / NOTES"
    )
  ]

  Dir.glob(File.join(ROOT, "_projects", "*.md")).sort.each do |path|
    data = front_matter(path)
    next if data["published"] == false

    technologies = data.fetch("technologies").split(",").map(&:strip).first(3)
    content << Content.new(
      key: "projects/#{File.basename(path, ".md")}",
      title: data.fetch("title"),
      description: data["description"] || data.fetch("excerpt"),
      kind: "PROJECT",
      metadata: technologies.join(" / ").upcase
    )
  end

  Dir.glob(File.join(ROOT, "_writeups", "*.md")).sort.each do |path|
    data = front_matter(path)
    next if data["published"] == false

    topics = Array(data.fetch("topics")).first(3)
    topics << data["difficulty"] if data["difficulty"]
    content << Content.new(
      key: "writeups/#{File.basename(path, ".md")}",
      title: data.fetch("title"),
      description: data.fetch("description"),
      kind: "WRITEUP",
      metadata: topics.join(" / ").upcase
    )
  end

  content
end

def escape(text)
  CGI.escapeHTML(text.to_s.gsub(/\s+/, " ").strip)
end

def visual_width(text)
  text.each_char.sum do |character|
    case character
    when " " then 0.34
    when /[ilI1|]/ then 0.31
    when /[mwMW@%]/ then 0.9
    when /[A-Z0-9]/ then 0.68
    when /[\-:.,']/ then 0.34
    else 0.56
    end
  end
end

def wrap(text, max_units)
  lines = []
  current = ""

  text.to_s.split.each do |word|
    candidate = current.empty? ? word : "#{current} #{word}"
    if current.empty? || visual_width(candidate) <= max_units
      current = candidate
    else
      lines << current
      current = word
    end
  end
  lines << current unless current.empty?
  lines
end

def fitted_lines(text, max_width:, max_lines:, sizes:)
  sizes.each do |size|
    lines = wrap(text, max_width.to_f / size)
    return [lines, size] if lines.length <= max_lines
  end

  size = sizes.last
  lines = wrap(text, max_width.to_f / size)
  visible = lines.first(max_lines)
  visible[-1] = "#{visible[-1].sub(/[\s,.;:!?-]+\z/, "")}…" if lines.length > max_lines
  [visible, size]
end

def x_mark(x:, y:, size:, mark:, cutout:, accent:)
  scale = size / 64.0
  <<~SVG
    <g transform="translate(#{x} #{y}) scale(#{scale})">
      <path fill="#{mark}" d="M10 9h13l9 14 9-14h13L39 32l15 23H41l-9-14-9 14H10l15-23L10 9Z"/>
      <path fill="#{cutout}" d="m32 24 5 8-5 8-5-8 5-8Z"/>
      <path fill="#{accent}" d="m32 28 2.5 4-2.5 4-2.5-4 2.5-4Z"/>
    </g>
  SVG
end

def build_favicon_svg
  <<~SVG
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Xoel Rodríguez">
      <!-- Generated by scripts/generate_social_images.rb from css/style.css tokens. -->
      <style>
        :root { --background: #{COLORS[:background]}; --mark: #{COLORS[:text]}; --accent: #{COLORS[:accent]}; }
        @media (prefers-color-scheme: light) {
          :root { --background: #{LIGHT_COLORS[:background]}; --mark: #{LIGHT_COLORS[:text]}; --accent: #{LIGHT_COLORS[:accent]}; }
        }
      </style>
      <rect width="64" height="64" rx="8" fill="var(--background)"/>
      <path fill="var(--mark)" d="M10 9h13l9 14 9-14h13L39 32l15 23H41l-9-14-9 14H10l15-23L10 9Z"/>
      <path fill="var(--background)" d="m32 24 5 8-5 8-5-8 5-8Z"/>
      <path fill="var(--accent)" d="m32 28 2.5 4-2.5 4-2.5-4 2.5-4Z"/>
    </svg>
  SVG
end

def og_svg(item)
  title_lines, title_size = fitted_lines(item.title, max_width: 710, max_lines: 3, sizes: [80, 74, 68, 62, 56, 52, 48, 44])
  description_lines, = fitted_lines(item.description, max_width: 700, max_lines: 3, sizes: [28, 26, 24, 22, 20])
  title_line_height = (title_size * 1.08).round
  title_y = 208
  description_y = title_y + (title_lines.length * title_line_height) + 42

  title_spans = title_lines.each_with_index.map do |line, index|
    %(<tspan x="72" y="#{title_y + (index * title_line_height)}">#{escape(line)}</tspan>)
  end.join
  description_spans = description_lines.each_with_index.map do |line, index|
    %(<tspan x="72" y="#{description_y + (index * 36)}">#{escape(line)}</tspan>)
  end.join

  <<~SVG
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <rect width="1200" height="630" fill="#{COLORS[:background]}"/>
      <rect width="12" height="630" fill="#{COLORS[:accent]}"/>

      #{x_mark(x: 72, y: 43, size: 38, mark: COLORS[:text], cutout: COLORS[:background], accent: COLORS[:accent])}
      <text x="128" y="72" fill="#{COLORS[:text]}" font-family="Martian Grotesk" font-size="24" font-weight="650" letter-spacing="0.4">XOEL RODRÍGUEZ</text>
      <text x="1128" y="72" fill="#{COLORS[:secondary]}" font-family="Atkinson Hyperlegible Mono" font-size="18" font-weight="500" text-anchor="end">xoelrdgz.github.io</text>
      <path d="M72 104H1128" stroke="#{COLORS[:border]}"/>
      <path d="M72 104H318" stroke="#{COLORS[:accent]}" stroke-width="3"/>

      <text fill="#{COLORS[:text]}" font-family="Martian Grotesk" font-size="#{title_size}" font-weight="720" letter-spacing="-1.3">#{title_spans}</text>
      <text fill="#{COLORS[:secondary]}" font-family="Atkinson Hyperlegible Next" font-size="28" font-weight="420">#{description_spans}</text>

      #{x_mark(x: 862, y: 166, size: 242, mark: COLORS[:text], cutout: COLORS[:background], accent: COLORS[:accent])}
      <path d="M834 143H1132M834 432H1132" stroke="#{COLORS[:border]}"/>

      <path d="M72 550H1128" stroke="#{COLORS[:border]}"/>
      <text x="72" y="592" fill="#{COLORS[:accent]}" font-family="Atkinson Hyperlegible Mono" font-size="20" font-weight="650" letter-spacing="1.2">#{escape(item.kind)}</text>
      <text x="1128" y="592" fill="#{COLORS[:secondary]}" font-family="Atkinson Hyperlegible Mono" font-size="18" font-weight="500" letter-spacing="0.5" text-anchor="end">#{escape(item.metadata)}</text>
    </svg>
  SVG
end

def fontconfig_file(directory)
  path = File.join(directory, "fonts.conf")
  File.write(path, <<~XML)
    <?xml version="1.0"?>
    <!DOCTYPE fontconfig SYSTEM "fonts.dtd">
    <fontconfig>
      <include ignore_missing="yes">/etc/fonts/fonts.conf</include>
      <dir>#{CGI.escapeHTML(FONTS_DIR)}</dir>
      <cachedir>#{CGI.escapeHTML(File.join(directory, "cache"))}</cachedir>
    </fontconfig>
  XML
  path
end

def render_svg(svg, output, width:, height:, environment:, temporary_directory:)
  source = File.join(temporary_directory, "source-#{Process.pid}-#{rand(1_000_000)}.svg")
  File.write(source, svg)
  FileUtils.mkdir_p(File.dirname(output))
  command = ["rsvg-convert", "--format", "png", "--width", width.to_s, "--height", height.to_s, "--output", output, source]
  _stdout, stderr, status = Open3.capture3(environment, *command)
  raise "Failed to render #{output}: #{stderr.strip}" unless status.success?
ensure
  FileUtils.rm_f(source) if source
end

def write_ico(png_paths, output)
  images = png_paths.map { |path| [File.binread(path), File.basename(path)[/\d+/].to_i] }
  offset = 6 + (16 * images.length)
  entries = images.map do |data, size|
    entry = [size, size, 0, 0, 1, 32, data.bytesize, offset].pack("C4v2V2")
    offset += data.bytesize
    entry
  end
  File.binwrite(output, [0, 1, images.length].pack("v3") + entries.join + images.map(&:first).join)
end

def generate
  unless system("rsvg-convert", "--version", out: File::NULL, err: File::NULL)
    abort "rsvg-convert is required. Install librsvg2-bin and run this script again."
  end

  content = site_content
  Dir.mktmpdir("social-images") do |temporary_directory|
    environment = { "FONTCONFIG_FILE" => fontconfig_file(temporary_directory) }
    expected = content.map { |item| File.join(OG_DIR, "#{item.key}.png") }
    Dir.glob(File.join(OG_DIR, "**", "*.png")).each { |path| FileUtils.rm_f(path) unless expected.include?(path) }

    content.each do |item|
      output = File.join(OG_DIR, "#{item.key}.png")
      render_svg(og_svg(item), output, width: 1200, height: 630, environment: environment, temporary_directory: temporary_directory)
      puts "generated #{output.delete_prefix("#{ROOT}/")}" 
    end

    File.write(FAVICON_SOURCE, build_favicon_svg)
    favicon_source = File.read(FAVICON_SOURCE, encoding: "UTF-8")
      .gsub("var(--background)", COLORS[:background])
      .gsub("var(--mark)", COLORS[:text])
      .gsub("var(--accent)", COLORS[:accent])
    { "favicon-32.png" => 32, "apple-touch-icon.png" => 180, "icon-192.png" => 192, "icon-512.png" => 512 }.each do |filename, size|
      output = File.join(ROOT, "assets", filename)
      render_svg(favicon_source, output, width: size, height: size, environment: environment, temporary_directory: temporary_directory)
      puts "generated assets/#{filename}"
    end

    favicon_16 = File.join(temporary_directory, "favicon-16.png")
    render_svg(favicon_source, favicon_16, width: 16, height: 16, environment: environment, temporary_directory: temporary_directory)
    write_ico([favicon_16, File.join(ROOT, "assets", "favicon-32.png")], File.join(ROOT, "favicon.ico"))
    puts "generated favicon.ico"

    maskable_svg = <<~SVG
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64">
        <rect width="64" height="64" fill="#{COLORS[:background]}"/>
        #{x_mark(x: 10, y: 10, size: 44, mark: COLORS[:text], cutout: COLORS[:background], accent: COLORS[:accent])}
      </svg>
    SVG
    maskable_output = File.join(ROOT, "assets", "icon-maskable-512.png")
    render_svg(maskable_svg, maskable_output, width: 512, height: 512, environment: environment, temporary_directory: temporary_directory)
    puts "generated assets/icon-maskable-512.png"
  end
end

generate
