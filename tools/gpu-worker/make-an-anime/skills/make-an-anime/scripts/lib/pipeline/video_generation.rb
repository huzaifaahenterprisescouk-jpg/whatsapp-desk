module Pipeline
  # Provider selection and input translation shared by shots, clips and video.
  # Auto uses H3 for static dialogue and Happy WAN for other shots.
  class VideoGeneration
    attr_reader :spec

    def initialize(project:, spec: {}, client: nil)
      @spec = project.generation.fetch(:video, {}).transform_keys(&:to_s).merge(spec)
      @client = client
      selection = @spec.fetch("model") { ENV.fetch("VIDEO_MODEL", "auto") }
      raise ArgumentError, "video model must be auto, happy-wan, minimax, h3 or seedance" unless %w[auto happy-wan happy_wan minimax h3 seedance].include?(selection)
      raise ArgumentError, "motion must be static or action" if @spec.key?("motion") && !%w[static action].include?(@spec["motion"])
      raise ArgumentError, "dialogue must be true or false" if @spec.key?("dialogue") && ![true, false].include?(@spec["dialogue"])
      @automatic = selection == "auto"
      @provider = @automatic ? (static_dialogue? ? "h3" : "happy-wan") : selection
      raise ArgumentError, "Seedance options require model: seedance" if !seedance? && (%w[draft draft_id task codec bitrate_mode end_user_id].any? { |k| @spec.key?(k) })
      if seedance? && %w[reference_image_urls reference_video_urls reference_audio_urls].any? { |k| @spec.key?(k) }
        raise ArgumentError, "Seedance uses image_urls, video_urls and audio_urls"
      end
      if !seedance? && !happy_wan? && %w[mode image_urls video_urls audio_urls reference_image_urls reference_video_urls reference_audio_urls generate_audio].any? { |k| @spec.key?(k) }
        raise ArgumentError, "Reference options require model: happy-wan or model: seedance"
      end
    end

    # A named audio track is mouth guidance; audio: true alone can be music.
    # Explicit motion metadata describes the actor, not whether the camera pans.
    def static_dialogue?
      dialogue = spec.fetch("dialogue") { spec["audio"].is_a?(String) && !spec["audio"].empty? }
      dialogue && spec.fetch("motion", "static") == "static"
    end

    def happy_wan? = %w[happy-wan happy_wan].include?(@provider)
    def seedance? = @provider == "seedance"
    def completion? = seedance? && !!spec["draft_id"]
    def reference? = (seedance? || happy_wan?) && (spec["mode"] == "reference" || spec["audio"] || %w[image_urls video_urls audio_urls reference_image_urls reference_video_urls reference_audio_urls].any? { |k| spec.key?(k) })
    def seconds(value)
      return Fal::Models::HappyWanImageToVideo.duration(value) if happy_wan?
      return value unless seedance?
      raise ArgumentError, "Seedance timeline shots need numeric seconds, not auto" if value == "auto"
      Fal::Models::SeedanceImageToVideo.duration(value).to_i
    end

    def model
      return reference? ? Fal::Models::HappyWanReferenceToVideo : Fal::Models::HappyWanImageToVideo if happy_wan?
      return Fal::Models::H3MaxImageToVideo unless seedance?
      return Fal::Models::SeedanceDraftComplete if completion?
      reference? ? Fal::Models::SeedanceReferenceToVideo : Fal::Models::SeedanceImageToVideo
    end

    def generate(prompt: nil, image_url: nil, end_image_url: nil, audio_url: nil, duration: nil, seed: nil)
      raise ArgumentError, "Static dialogue needs an audio track" if @automatic && static_dialogue? && !audio_url
      @spec["audio"] = true if happy_wan? && audio_url
      adapter = model.new(client: @client || Fal::Client.new)
      return adapter.complete(draft_id: spec.fetch("draft_id"), **spec.slice("codec").transform_keys(&:to_sym)) if completion?
      resolution = spec.fetch("resolution") { ENV.fetch("VIDEO_RES", model::DEFAULT_RES) }
      if happy_wan?
        return generate_happy_wan(adapter, prompt, image_url, end_image_url, audio_url, duration, seed, resolution)
      end
      unless seedance?
        resolution = resolution.to_s.upcase
        resolution = "768P" if @automatic && resolution == "720P"
        return adapter.animate(prompt: prompt, image_url: image_url, end_image_url: end_image_url,
          target_audio_url: audio_url, duration: duration, seed: seed, resolution: resolution)
      end
      raise ArgumentError, "Seedance mode must be image or reference" if spec["mode"] && !%w[image reference].include?(spec["mode"])
      raise ArgumentError, "Seedance image mode does not support reference audio/media; use mode: reference" if spec["mode"] == "image" && reference?
      options = spec.slice("draft", "generate_audio", "aspect_ratio", "codec", "bitrate_mode", "task", "end_user_id").transform_keys(&:to_sym)
      options.merge!(resolution: resolution, duration: duration, prompt: prompt)
      if reference?
        raise ArgumentError, "Seedance reference mode has no pinned end frame; use image mode without audio" if end_image_url
        images = spec.fetch("image_urls") { Array(image_url) }
        audios = Array(spec["audio_urls"]) + Array(audio_url)
        if audio_url
          options[:prompt] = "#{prompt}\n\nUse @Audio#{audios.size} for the performance timing and speech."
          options[:generate_audio] = spec.fetch("generate_audio", true)
        end
        adapter.animate(**options, image_urls: images, video_urls: spec.fetch("video_urls", []), audio_urls: audios, seed: seed)
      else
        raise ArgumentError, "Seedance image-to-video has no seed input; use reference mode for a seed" if seed
        adapter.animate(**options, image_url: image_url, end_image_url: end_image_url)
      end
    end

    def metadata(result)
      { endpoint: model.endpoint, request_id: result.request_id, input: result.input,
        draft_id: result.output["draft_id"], seed: result.output["seed"] }.compact
    end

    private

    def generate_happy_wan(adapter, prompt, image_url, end_image_url, audio_url, duration, seed, resolution)
      raise ArgumentError, "Happy WAN has no seed input" if seed
      raise ArgumentError, "Happy WAN mode must be image or reference" if spec["mode"] && !%w[image reference].include?(spec["mode"])
      raise ArgumentError, "Happy WAN image mode does not support reference audio/media; use mode: reference" if spec["mode"] == "image" && reference?
      options = spec.slice("aspect_ratio", "enable_safety_checker").transform_keys(&:to_sym)
      options.merge!(prompt: prompt, duration: duration, resolution: resolution, audio: spec.fetch("generate_audio", !!audio_url))
      if reference?
        raise ArgumentError, "Happy WAN reference mode has no pinned end frame; use image mode without audio" if end_image_url
        images = spec.fetch("reference_image_urls") { spec.fetch("image_urls") { Array(image_url) } }
        videos = spec.fetch("reference_video_urls") { spec.fetch("video_urls", []) }
        audios = Array(spec.fetch("reference_audio_urls") { spec.fetch("audio_urls", []) }) + Array(audio_url)
        options[:prompt] = "#{prompt}\n\nUse Audio #{audios.size} for the performance timing and speech." if audio_url
        adapter.animate(**options, reference_image_urls: images, reference_video_urls: videos, reference_audio_urls: audios)
      else
        adapter.animate(**options, start_image_url: image_url, end_image_url: end_image_url)
      end
    end
  end
end
