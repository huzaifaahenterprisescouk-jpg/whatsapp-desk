require_relative "base"

module Fal
  module Models
    class HappyWanImageToVideo < Base
      ENDPOINT = "alibaba/happy-wan/image-to-video".freeze
      DEFAULT_RES = "720p".freeze
      DEFAULTS = { resolution: DEFAULT_RES, audio: false }.freeze
      PARAMS = %i[prompt start_image_url end_image_url resolution aspect_ratio duration audio enable_safety_checker].freeze

      def self.duration(seconds)
        value = Float(seconds)
        raise ArgumentError, "Happy WAN duration must be positive and at most 45 seconds" unless value.finite? && value > 0 && value <= 45
        [2, value.ceil].max
      end

      def animate(prompt:, duration:, **opts)
        call(prompt: prompt, duration: duration, **opts)
      end

      def call(**input)
        input[:duration] = self.class.duration(input[:duration]) if input.key?(:duration)
        input[:resolution] = input[:resolution].downcase if input[:resolution].is_a?(String)
        super(**input)
      end

      private

      def validate!(input)
        unknown = input.keys - self.class::PARAMS
        raise ArgumentError, "Happy WAN: unsupported params #{unknown.join(', ')}" if unknown.any?
        raise ArgumentError, "Happy WAN needs a prompt of 1-25000 characters" unless input[:prompt].is_a?(String) && !input[:prompt].strip.empty? && input[:prompt].length <= 25_000
        raise ArgumentError, "Happy WAN resolution must be 480p, 720p or 1080p" unless %w[480p 720p 1080p].include?(input[:resolution])
        if input[:aspect_ratio] && !%w[adaptive 21:9 16:9 4:3 1:1 3:4 9:16].include?(input[:aspect_ratio])
          raise ArgumentError, "Unsupported Happy WAN aspect_ratio"
        end
        %i[audio enable_safety_checker].each do |key|
          raise ArgumentError, "#{key} must be true or false" if input.key?(key) && ![true, false].include?(input[key])
        end
        super
      end
    end
  end
end
