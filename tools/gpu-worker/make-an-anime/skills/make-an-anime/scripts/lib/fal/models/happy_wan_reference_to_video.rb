require_relative "happy_wan_image_to_video"

module Fal
  module Models
    class HappyWanReferenceToVideo < HappyWanImageToVideo
      ENDPOINT = "alibaba/happy-wan/reference-to-video".freeze
      PARAMS = %i[prompt reference_image_urls reference_video_urls reference_audio_urls resolution aspect_ratio duration audio enable_safety_checker].freeze

      private

      def validate!(input)
        { reference_image_urls: 50, reference_video_urls: 10, reference_audio_urls: 10 }.each do |key, limit|
          values = input.fetch(key, [])
          raise ArgumentError, "#{key} must be an array of up to #{limit} URLs" unless values.is_a?(Array) && values.size <= limit && values.all? { |v| v.is_a?(String) && !v.empty? }
        end
        super
      end
    end
  end
end
