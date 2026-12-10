import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
const auth=vi.hoisted(()=>({signInWithOtp:vi.fn(),verifyOtp:vi.fn()}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth}}));
vi.mock('@/lib/business-context',()=>({useBusiness:()=>({user:null,ready:true,signOut:vi.fn()})}));
import {PhoneAccount} from '@/components/phone-account';
afterEach(cleanup);beforeEach(()=>vi.resetAllMocks());
describe('Phone OTP UI (provider responses simulated)',()=>{
 it('requests phone signup OTP then verifies SMS code',async()=>{
  auth.signInWithOtp.mockResolvedValue({error:null});auth.verifyOtp.mockResolvedValue({error:null});render(<PhoneAccount/>);
  fireEvent.change(screen.getByLabelText('Login mobile number'),{target:{value:'9876543210'}});fireEvent.click(screen.getByRole('button',{name:'Send OTP'}));
  await screen.findByLabelText('SMS code');expect(auth.signInWithOtp).toHaveBeenCalledWith({phone:'+919876543210',options:{shouldCreateUser:true}});
  fireEvent.change(screen.getByLabelText('SMS code'),{target:{value:'123456'}});fireEvent.click(screen.getByRole('button',{name:'Verify & sign in'}));await waitFor(()=>expect(auth.verifyOtp).toHaveBeenCalledWith({phone:'+919876543210',token:'123456',type:'sms'}));
 });
 it('does not advance when SMS delivery fails',async()=>{
  auth.signInWithOtp.mockResolvedValue({error:new Error('Phone signups are disabled')});render(<PhoneAccount/>);fireEvent.change(screen.getByLabelText('Login mobile number'),{target:{value:'9876543210'}});fireEvent.click(screen.getByRole('button',{name:'Send OTP'}));expect(await screen.findByRole('alert')).toBeVisible();expect(screen.queryByLabelText('SMS code')).not.toBeInTheDocument();
 });
 it('keeps code input when OTP verification fails for retry',async()=>{
  auth.signInWithOtp.mockResolvedValue({error:null});auth.verifyOtp.mockResolvedValue({error:new Error('Invalid OTP')});render(<PhoneAccount/>);fireEvent.change(screen.getByLabelText('Login mobile number'),{target:{value:'9876543210'}});fireEvent.click(screen.getByRole('button',{name:'Send OTP'}));fireEvent.change(await screen.findByLabelText('SMS code'),{target:{value:'123456'}});fireEvent.click(screen.getByRole('button',{name:'Verify & sign in'}));await screen.findByRole('alert');expect(screen.getByLabelText('SMS code')).toHaveValue('123456');
 });
});
