require_relative "spec_helper"

RSpec.describe "Automatic hybrid video routing", :core do
  let(:client) { double('Fal client') }
  let(:project) { double('project', generation: {}) }
  let(:output) { { 'video' => { 'url' => 'fixture://video' } } }
  def generation(spec = {})
    Pipeline::VideoGeneration.new(project: project, spec: spec, client: client)
  end

  it 'uses H3 with exact target audio and pinned frames for static dialogue' do
    g = generation('audio' => 'mei', 'camera' => { 'move' => 'slow push-in' })
    expect(g.model).to eq(Fal::Models::H3MaxImageToVideo)
    expect(g.seconds(2.5)).to eq(2.5)
    expect(client).to receive(:run).with(Fal::Models::H3MaxImageToVideo.endpoint,
      hash_including(resolution: '768P', duration: 2.5, target_audio_url: 'voice', image_url: 'image', end_image_url: 'end', prompt: 'speaks')).and_return(['h3', output])
    result = g.generate(prompt: 'speaks', image_url: 'image', end_image_url: 'end', audio_url: 'voice', duration: 2.5)
    expect(g.metadata(result)[:endpoint]).to eq(Fal::Models::H3MaxImageToVideo.endpoint)
  end

  it 'uses Happy WAN for action dialogue, silent shots and music-only audio' do
    expect(generation('audio' => 'hero', 'motion' => 'action').model).to eq(Fal::Models::HappyWanReferenceToVideo)
    expect(generation('motion' => 'static').model).to eq(Fal::Models::HappyWanImageToVideo)
    expect(generation('audio' => true).model).to eq(Fal::Models::HappyWanReferenceToVideo)
    expect(generation('audio' => 'ambience', 'dialogue' => false).model).to eq(Fal::Models::HappyWanReferenceToVideo)
    expect(generation('audio' => true, 'dialogue' => true).model).to eq(Fal::Models::H3MaxImageToVideo)
  end

  it 'keeps explicit model overrides and supports auto at each selection level' do
    expect(generation('audio' => 'mei', 'model' => 'happy-wan').model).to eq(Fal::Models::HappyWanReferenceToVideo)
    ENV['VIDEO_MODEL'] = 'h3'
    expect(generation.model).to eq(Fal::Models::H3MaxImageToVideo)
    expect(generation('model' => 'auto', 'motion' => 'action').model).to eq(Fal::Models::HappyWanImageToVideo)
    allow(project).to receive(:generation).and_return(video: {model: 'auto'})
    expect(generation('audio' => 'mei').model).to eq(Fal::Models::H3MaxImageToVideo)
    expect(generation('audio' => 'mei', 'model' => 'seedance').model).to eq(Fal::Models::SeedanceReferenceToVideo)
  end

  it 'maps the shared 720p tier to H3 768P only in automatic mode' do
    ENV['VIDEO_RES'] = '720p'
    expect(client).to receive(:run).with(Fal::Models::H3MaxImageToVideo.endpoint, hash_including(resolution: '768P')).and_return(['h3', output])
    generation('audio' => 'mei').generate(prompt: 'speaks', image_url: 'image', audio_url: 'voice', duration: 3)
    expect(client).to receive(:run).with(Fal::Models::HappyWanImageToVideo.endpoint, hash_including(resolution: '720p')).and_return(['wan', output])
    generation.generate(prompt: 'runs', image_url: 'image', duration: 3)
  end

  it 'rejects misspelled performance metadata before submitting' do
    expect(client).not_to receive(:run)
    expect { generation('audio' => 'mei').generate(prompt: 'talk', duration: 3) }.to raise_error(ArgumentError, /audio track/)
    expect { generation('motion' => 'actoin') }.to raise_error(ArgumentError, /motion/)
    expect { generation('dialogue' => 'true') }.to raise_error(ArgumentError, /dialogue/)
  end
end
