require_relative "spec_helper"

RSpec.describe "Happy WAN routing", :core do
  let(:client) { double("Fal client") }
  let(:project) { double("project", generation: {}) }
  let(:output) { { "video" => { "url" => "fixture://video" } } }
  def generation(spec = {})
    Pipeline::VideoGeneration.new(project: project, spec: spec, client: client)
  end

  it "defaults to 720p and maps pinned frames with integer durations" do
    expect(client).to receive(:run).with("alibaba/happy-wan/image-to-video",
      { prompt: "move", start_image_url: "start", end_image_url: "end", duration: 3, resolution: "720p", audio: false }).and_return(["wan", output])
    g = generation
    expect(g.seconds(0.5)).to eq(2)
    g.generate(prompt: "move", image_url: "start", end_image_url: "end", duration: 2.1)
  end

  it "maps audio and references and records the actual endpoint" do
    expect(client).to receive(:run).with("alibaba/happy-wan/reference-to-video", hash_including(
      reference_image_urls: ["start"], reference_video_urls: ["video"], reference_audio_urls: ["voice"],
      audio: true, duration: 3, resolution: "720p", prompt: "speak\n\nUse Audio 1 for the performance timing and speech.")).and_return(["wan", output])
    g = generation("reference_video_urls" => ["video"])
    result = g.generate(prompt: "speak", image_url: "start", audio_url: "voice", duration: 3)
    expect(g.metadata(result)[:endpoint]).to eq("alibaba/happy-wan/reference-to-video")
  end

  it "supports explicit selection and resolution overrides" do
    ENV["VIDEO_MODEL"] = "happy-wan"
    ENV["VIDEO_RES"] = "1080P"
    expect(client).to receive(:run).with(Fal::Models::HappyWanImageToVideo.endpoint, hash_including(resolution: "1080p")).and_return(["wan", output])
    generation.generate(prompt: "move", image_url: "image", duration: 4)
    allow(project).to receive(:generation).and_return(video: { model: "happy-wan", resolution: "480p" })
    expect(client).to receive(:run).with(Fal::Models::HappyWanImageToVideo.endpoint, hash_including(resolution: "720p")).and_return(["wan", output])
    generation("resolution" => "720p").generate(prompt: "move", duration: 2)
  end

  it "rejects unsupported combinations and invalid durations before submission" do
    expect(client).not_to receive(:run)
    [0, -1, 45.1, Float::INFINITY].each do |seconds|
      expect { generation.seconds(seconds) }.to raise_error(ArgumentError, /duration/)
    end
    expect { generation.generate(prompt: "x", duration: 2, seed: 1) }.to raise_error(ArgumentError, /seed/)
    expect { generation.generate(prompt: "x", duration: 2, end_image_url: "end", audio_url: "voice") }.to raise_error(ArgumentError, /pinned end frame/)
    expect { generation("mode" => "image").generate(audio_url: "voice") }.to raise_error(ArgumentError, /reference audio/)
    expect { generation("reference_image_urls" => ["x"] * 51).generate(prompt: "x", duration: 2) }.to raise_error(ArgumentError, /50 URLs/)
    expect { generation("resolution" => "768P").generate(prompt: "x", duration: 2) }.to raise_error(ArgumentError, /resolution/)
  end

  it "routes single-video audio without an implicit pinned end frame" do
    allow(project).to receive(:step?).and_return(false)
    allow(project).to receive(:fetch!).with(:ref_base, :url).and_return("image")
    allow(project).to receive(:fetch!).with(:music, :url).and_return("song")
    allow(project).to receive(:prompt).with("04_video").and_return("sings")
    allow(project).to receive(:duration).and_return(3)
    expect(client).to receive(:run).with(Fal::Models::HappyWanReferenceToVideo.endpoint,
      hash_including(reference_image_urls: ["image"], reference_audio_urls: ["song"], duration: 3, resolution: "720p")).and_return(["wan", output])
    Pipeline::Steps::Video.new(project: project, client: client).submit
  end

  it "registers both schemas" do
    expect(Toolkit::Operations.new.endpoints).to include(Fal::Models::HappyWanImageToVideo.endpoint, Fal::Models::HappyWanReferenceToVideo.endpoint)
  end
end
